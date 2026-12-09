import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'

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
