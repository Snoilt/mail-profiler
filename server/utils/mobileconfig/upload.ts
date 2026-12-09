import type { PlistValue } from 'plist'
import type { PayloadSummary } from '../../../shared/types/extra'
import type { PlistObject } from './plist'
import { Buffer } from 'node:buffer'
import forge from 'node-forge'
import { build, parseBinary } from 'plist'
import { extractPayloads, parsePlist, ProfileParseError } from './plist'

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

  const root: PlistValue = startsWith(buf, 'bplist')
    ? parseBinary(buf)
    : parsePlist(buf.toString('utf8'))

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

export function summarizePayloads(xml: string): PayloadSummary[] {
  return extractPayloads(parsePlist(xml)).map(p => ({
    uuid: String(p.PayloadUUID),
    type: String(p.PayloadType),
    displayName: String(p.PayloadDisplayName ?? p.PayloadDescription ?? p.PayloadType),
    identifier: String(p.PayloadIdentifier ?? ''),
    ...describeAccount(p),
  }))
}

/** Which email address an account payload sets up, and as what. */
function describeAccount(p: PlistObject): { email: string | null, service: string | null } {
  const text = (v: PlistValue | undefined) => typeof v === 'string' && v.includes('@')
    ? v.trim().toLowerCase()
    : null
  switch (p.PayloadType) {
    case 'com.apple.mail.managed':
      return {
        email: text(p.EmailAddress),
        service: p.EmailAccountType === 'EmailTypePOP'
          ? 'POP/SMTP'
          : 'IMAP/SMTP',
      }
    case 'com.apple.eas.account':
      return { email: text(p.EmailAddress) ?? text(p.UserName), service: 'Exchange' }
    case 'com.apple.google-oauth':
      return {
        email: text(p.EmailAddress),
        service: 'Google account',
      }
    // Calendar and contacts accounts carry no address; a login that is one is the best guess.
    case 'com.apple.caldav.account':
      return {
        email: text(p.CalDAVUsername),
        service: 'Calendar',
      }
    case 'com.apple.carddav.account':
      return {
        email: text(p.CardDAVUsername),
        service: 'Contacts',
      }
    default:
      return { email: null, service: null }
  }
}

/** The upload's own PayloadDisplayName, if it has one. */
export function profileDisplayName(xml: string): string | null {
  const root = parsePlist(xml) as PlistObject
  return typeof root.PayloadDisplayName === 'string'
    ? root.PayloadDisplayName
    : null
}
