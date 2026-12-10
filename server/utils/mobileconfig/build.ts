import type { AccountSettings, ProfileSettings } from './accounts'
import type { Payload, PlistObject } from './plist'
import { build } from 'plist'
import { buildAccountPayloads } from './accounts'
import { extractPayloads, parsePlist, remapStrings } from './plist'
import { uuidV5 } from './uuid'

export interface ExtraSource {
  name: string
  plistXml: string
  excludedPayloadUuids: string[]
}

/**
 * Builds the full .mobileconfig for a profile: the payloads of each of its
 * email addresses plus the payloads of the uploaded profiles merged into it.
 *
 * Identifiers and UUIDs derive from the profile's id, so downloading it again
 * after a change replaces the installed profile instead of adding a second one.
 */
export function buildProfile(d: ProfileSettings, extras: ExtraSource[], identifierPrefix: string): string {
  const baseId = `${identifierPrefix}.profile${d.id}`
  const uuidSeed = `${d.userId}:profile${d.id}`
  const accounts = d.accounts.flatMap(a => buildAccountPayloads(a, uuidSeed, baseId))
  const merged = mergeExtraPayloads(extras, baseId, new Set(accounts.map(p => p.PayloadIdentifier as string)))

  const profile: PlistObject = {
    PayloadContent: [
      ...accounts,
      ...merged,
    ],
    PayloadDisplayName: d.name,
    PayloadDescription: describe(d.accounts),
    PayloadIdentifier: baseId,
    PayloadType: 'Configuration',
    PayloadUUID: uuidV5(`${uuidSeed}:profile`),
    PayloadVersion: 1,
    PayloadRemovalDisallowed: false,
    ...(d.organization
      ? { PayloadOrganization: d.organization }
      : {}),
  }

  return build(profile)
}

/**
 * Builds a .mobileconfig with just one of a profile's email addresses, and
 * none of its uploads.
 *
 * Identifiers and UUIDs derive from the address's id, apart from those of the
 * whole profile: iOS refuses a profile whose payloads are already installed
 * from another one, so a device can hold the whole profile and a single
 * address of it side by side, and downloading the address again after a
 * change replaces it.
 */
export function buildAccountProfile(
  d: Omit<ProfileSettings, 'accounts'>,
  accountId: number,
  account: AccountSettings,
  identifierPrefix: string,
): string {
  const baseId = `${identifierPrefix}.profile${d.id}.account${accountId}`
  const uuidSeed = `${d.userId}:profile${d.id}:account${accountId}`

  const profile: PlistObject = {
    PayloadContent: buildAccountPayloads(account, uuidSeed, baseId),
    PayloadDisplayName: account.description || account.email,
    PayloadDescription: describe([account]),
    PayloadIdentifier: baseId,
    PayloadType: 'Configuration',
    PayloadUUID: uuidV5(`${uuidSeed}:profile`),
    PayloadVersion: 1,
    PayloadRemovalDisallowed: false,
    ...(d.organization
      ? { PayloadOrganization: d.organization }
      : {}),
  }

  return build(profile)
}

/** The profile's description, shown before installing it. */
function describe(accounts: AccountSettings[]): string {
  if (accounts.length === 0) return 'Sets up settings on this device.'
  const emails = accounts.map(a => a.email)
  const list = emails.length === 1
    ? emails[0]
    : `${emails.slice(0, -1).join(', ')} and ${emails.at(-1)}`
  const google = accounts.filter(a => a.mailType === 'google').length
  const signIn = google === 0
    ? 'You will be asked for your password.'
    : google === accounts.length
      ? 'You will be asked to sign in with Google.'
      : 'You will be asked for your password or to sign in with Google.'
  return `Sets up ${list} on this device. ${signIn}`
}

/**
 * The payloads of the uploads, ready to add to a generated profile.
 *
 * Uploaded payloads get a UUID and identifier of their own in every generated
 * profile. A user may install several profiles that all carry the same upload,
 * and iOS refuses a profile whose payload UUID or identifier is already
 * installed from another one.
 */
function mergeExtraPayloads(extras: ExtraSource[], baseId: string, takenIds: Set<string>): Payload[] {
  const picked: Payload[] = []
  const seen = new Set<string>()
  for (const extra of extras) {
    const excluded = new Set(extra.excludedPayloadUuids)
    for (const payload of extractPayloads(parsePlist(extra.plistXml))) {
      const uuid = payload.PayloadUUID as string
      // Excluded, or the same payload uploaded twice: keep the first copy.
      if (excluded.has(uuid) || seen.has(uuid)) continue
      seen.add(uuid)
      picked.push(payload)
    }
  }

  const uuidMap = new Map(picked.map(p => [
    p.PayloadUUID as string,
    uuidV5(`${baseId}:extra:${p.PayloadUUID as string}`),
  ]))

  return picked.map((payload) => {
    // References between payloads (a Wi-Fi payload pointing at its
    // certificate, say) are plain UUID strings; rewrite them to match.
    const remapped = remapStrings(payload, uuidMap) as Payload
    const base = `${baseId}.extra.${String(payload.PayloadIdentifier ?? payload.PayloadUUID)}`
    let id = base
    for (let n = 2; takenIds.has(id); n++) id = `${base}.${n}`
    takenIds.add(id)
    return { ...remapped, PayloadIdentifier: id }
  })
}
