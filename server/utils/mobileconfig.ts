import type { PlistValue } from 'plist'
import type { PayloadSummary } from '../../shared/domain'
import type { Domain } from '../db/schema'
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import forge from 'node-forge'
import { build, parse, parseBinary } from 'plist'

export interface PlistObject { [key: string]: PlistValue }

type Payload = PlistObject

/** Fixed namespace so the same input always yields the same UUID. */
const NAMESPACE = 'b6f1f7e2-3c4d-4e5f-8a9b-0c1d2e3f4a5b'

/** RFC 4122 version 5 UUID (SHA-1, name-based). */
export function uuidV5(name: string, namespace = NAMESPACE): string {
  const ns = Buffer.from(namespace.replace(/-/g, ''), 'hex')
  const hash = createHash('sha1').update(ns).update(name).digest()
  hash[6] = (hash[6]! & 0x0F) | 0x50
  hash[8] = (hash[8]! & 0x3F) | 0x80
  const hex = hash.subarray(0, 16).toString('hex').toUpperCase()
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export interface ProfileUser {
  email: string
  name: string
}

function username(d: Domain, email: string): string {
  return d.usernameFormat === 'localpart'
    ? email.split('@')[0]!
    : email
}

/** Builds the payloads for one user from the domain settings. Passwords are never included. */
export function buildDomainPayloads(d: Domain, user: ProfileUser, baseId: string): Payload[] {
  const login = username(d, user.email)
  const payloads: Payload[] = []

  function common(kind: string, type: string, displayName: string): Payload {
    return {
      PayloadType: type,
      PayloadVersion: 1,
      PayloadIdentifier: `${baseId}.${kind}`,
      PayloadUUID: uuidV5(`${user.email}:${d.domain}:${kind}`),
      PayloadDisplayName: displayName,
    }
  }

  if (d.mailType === 'imap' && d.imapHost && d.smtpHost) {
    payloads.push({
      ...common('mail', 'com.apple.mail.managed', `${d.accountDescription} (Mail)`),
      EmailAccountDescription: d.accountDescription,
      EmailAccountName: user.name || user.email,
      EmailAccountType: 'EmailTypeIMAP',
      EmailAddress: user.email,
      IncomingMailServerAuthentication: 'EmailAuthPassword',
      IncomingMailServerHostName: d.imapHost,
      IncomingMailServerPortNumber: d.imapPort ?? 993,
      IncomingMailServerUseSSL: d.imapSsl,
      IncomingMailServerUsername: login,
      OutgoingMailServerAuthentication: 'EmailAuthPassword',
      OutgoingMailServerHostName: d.smtpHost,
      OutgoingMailServerPortNumber: d.smtpPort ?? 587,
      OutgoingMailServerUseSSL: d.smtpSsl,
      OutgoingMailServerUsername: login,
      OutgoingPasswordSameAsIncomingPassword: true,
    })
  }

  if (d.mailType === 'exchange' && d.exchangeHost) {
    payloads.push({
      ...common('exchange', 'com.apple.eas.account', `${d.accountDescription} (Exchange)`),
      EmailAddress: user.email,
      Host: d.exchangeHost,
      SSL: d.exchangeSsl,
      UserName: login,
    })
  }

  if (d.caldavEnabled && d.caldavHost) {
    payloads.push({
      ...common('caldav', 'com.apple.caldav.account', `${d.accountDescription} (Calendar)`),
      CalDAVAccountDescription: d.accountDescription,
      CalDAVHostName: d.caldavHost,
      CalDAVPort: d.caldavPort ?? (d.caldavSsl ? 443 : 80),
      CalDAVUseSSL: d.caldavSsl,
      CalDAVUsername: login,
      ...(d.caldavPrincipalUrl
        ? {
            CalDAVPrincipalURL: expand(d.caldavPrincipalUrl, user.email, login),
          }
        : {}),
    })
  }

  if (d.carddavEnabled && d.carddavHost) {
    payloads.push({
      ...common('carddav', 'com.apple.carddav.account', `${d.accountDescription} (Contacts)`),
      CardDAVAccountDescription: d.accountDescription,
      CardDAVHostName: d.carddavHost,
      CardDAVPort: d.carddavPort ?? (d.carddavSsl ? 443 : 80),
      CardDAVUseSSL: d.carddavSsl,
      CardDAVUsername: login,
      ...(d.carddavPrincipalUrl
        ? {
            CardDAVPrincipalURL: expand(d.carddavPrincipalUrl, user.email, login),
          }
        : {}),
    })
  }

  return payloads
}

/** Replaces {email} and {username} placeholders in principal URLs. */
function expand(template: string, email: string, login: string): string {
  return template
    .replaceAll('{email}', encodeURIComponent(email))
    .replaceAll('{username}', encodeURIComponent(login))
}

export interface ExtraSource {
  name: string
  plistXml: string
  excludedPayloadUuids: string[]
}

/**
 * Builds the full .mobileconfig for a user: the domain's accounts plus the
 * payloads of every uploaded profile that applies.
 */
export function buildProfile(d: Domain, user: ProfileUser, extras: ExtraSource[], identifierPrefix: string): string {
  const baseId = `${identifierPrefix}.${d.domain}.${user.email.replace(/[^\w-]/g, '_')}`
  const content = buildDomainPayloads(d, user, baseId)

  const seenUuids = new Set(content.map(p => p.PayloadUUID as string))
  const seenIds = new Set(content.map(p => p.PayloadIdentifier as string))

  for (const extra of extras) {
    const excluded = new Set(extra.excludedPayloadUuids)
    for (const payload of extractPayloads(parsePlist(extra.plistXml))) {
      const uuid = payload.PayloadUUID as string
      if (excluded.has(uuid)) continue
      // The same payload uploaded twice: keep the first copy.
      if (seenUuids.has(uuid)) continue
      let id = payload.PayloadIdentifier as string
      // Identifiers must be unique inside one profile; suffix clashes.
      // UUIDs stay untouched because other payloads refer to them (e.g. a Wi-Fi
      // payload's certificate reference).
      for (let n = 2; seenIds.has(id); n++)
        id = `${payload.PayloadIdentifier as string}.${n}`
      seenUuids.add(uuid)
      seenIds.add(id)
      content.push({ ...payload, PayloadIdentifier: id })
    }
  }

  const profile: PlistObject = {
    PayloadContent: content,
    PayloadDisplayName: d.accountDescription,
    PayloadDescription: `Sets up ${user.email} on this device. You will be asked for your password.`,
    PayloadIdentifier: baseId,
    PayloadType: 'Configuration',
    PayloadUUID: uuidV5(`${user.email}:${d.domain}:profile`),
    PayloadVersion: 1,
    PayloadRemovalDisallowed: false,
    ...(d.organization
      ? { PayloadOrganization: d.organization }
      : {}),
  }

  return build(profile)
}

// ---------------------------------------------------------------------------
// Reading uploaded profiles
// ---------------------------------------------------------------------------

export class ProfileParseError extends Error {}

function startsWith(buf: Buffer, text: string): boolean {
  return buf.subarray(0, text.length).toString('latin1') === text
}

/**
 * Accepts an uploaded .mobileconfig (XML plist, binary plist, or a signed
 * PKCS#7 envelope around either) and returns it as an XML plist string.
 */
export function normalizeUploadedProfile(input: Buffer): string {
  let buf = input
  const head = buf.subarray(0, 64).toString('latin1').trimStart()

  if (!head.startsWith('<') && !startsWith(buf, 'bplist')) buf = unwrapPkcs7(buf)

  let root: PlistValue
  if (startsWith(buf, 'bplist')) {
    root = parseBinary(buf)
  }
  else {
    root = parsePlist(buf.toString('utf8'))
  }

  const payloads = extractPayloads(root)
  if (payloads.length === 0) throw new ProfileParseError('The profile contains no payloads.')
  for (const p of payloads) {
    if (typeof p.PayloadUUID !== 'string' || typeof p.PayloadType !== 'string') throw new ProfileParseError('A payload is missing PayloadUUID or PayloadType.')
  }
  return build(root as PlistObject)
}

function unwrapPkcs7(buf: Buffer): Buffer {
  try {
    const asn1 = forge.asn1.fromDer(forge.util.createBuffer(buf.toString('binary')))
    const msg = forge.pkcs7.messageFromAsn1(asn1) as forge.pkcs7.PkcsSignedData & { rawCapture?: { content?: forge.asn1.Asn1 } }
    // For signed data, the encapsulated content is an OCTET STRING, possibly
    // split into constructed chunks.
    const captured = msg.rawCapture?.content
    if (!captured) throw new Error('no content')
    return Buffer.from(collectOctets(captured), 'binary')
  }
  catch {
    throw new ProfileParseError('Not a valid profile: expected an XML/binary plist or a signed profile.')
  }
}

function collectOctets(node: forge.asn1.Asn1): string {
  if (typeof node.value === 'string') return node.value
  return node.value.map(collectOctets).join('')
}

export function parsePlist(xml: string): PlistValue {
  try {
    return parse(xml)
  }
  catch {
    throw new ProfileParseError('The profile is not a valid property list.')
  }
}

/** The payloads of a configuration profile, or the object itself if it is a bare payload. */
export function extractPayloads(root: PlistValue): Payload[] {
  if (!root || typeof root !== 'object' || Array.isArray(root) || root instanceof Date || root instanceof Uint8Array) throw new ProfileParseError('The profile is not a dictionary.')
  const obj = root as PlistObject
  if (Array.isArray(obj.PayloadContent) && obj.PayloadType === 'Configuration') return obj.PayloadContent.filter((p): p is Payload => !!p && typeof p === 'object' && !Array.isArray(p))
  return []
}

export function summarizePayloads(xml: string): PayloadSummary[] {
  return extractPayloads(parsePlist(xml)).map(p => ({
    uuid: String(p.PayloadUUID),
    type: String(p.PayloadType),
    displayName: String(p.PayloadDisplayName ?? p.PayloadDescription ?? p.PayloadType),
    identifier: String(p.PayloadIdentifier ?? ''),
  }))
}

export function profileDisplayName(xml: string): string | null {
  const root = parsePlist(xml) as PlistObject
  return typeof root.PayloadDisplayName === 'string'
    ? root.PayloadDisplayName
    : null
}
