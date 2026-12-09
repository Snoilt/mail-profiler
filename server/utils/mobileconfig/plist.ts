import type { PlistValue } from 'plist'
import { parse } from 'plist'

export interface PlistObject { [key: string]: PlistValue }

/** One entry of a configuration profile's PayloadContent. */
export type Payload = PlistObject

/** An uploaded profile could not be read; the message is safe to show the user. */
export class ProfileParseError extends Error {}

export function parsePlist(xml: string): PlistValue {
  try {
    return parse(xml)
  }
  catch {
    throw new ProfileParseError('The profile is not a valid property list.')
  }
}

function isDictionary(value: PlistValue): value is PlistObject {
  return !!value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date) && !(value instanceof Uint8Array)
}

/** The payloads of a configuration profile; none when it is not one. */
export function extractPayloads(root: PlistValue): Payload[] {
  if (!isDictionary(root)) throw new ProfileParseError('The profile is not a dictionary.')
  if (Array.isArray(root.PayloadContent) && root.PayloadType === 'Configuration') return root.PayloadContent.filter(isDictionary)
  return []
}

/** Deep copy of a plist value with every string found in `map` replaced. */
export function remapStrings(value: PlistValue, map: Map<string, string>): PlistValue {
  if (typeof value === 'string') return map.get(value) ?? map.get(value.toUpperCase()) ?? value
  if (Array.isArray(value)) return value.map(v => remapStrings(v, map))
  if (isDictionary(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [
      k,
      remapStrings(v, map),
    ]))
  }
  return value
}
