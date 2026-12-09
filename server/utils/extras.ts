import type { H3Event } from 'h3'
import type { ExtraProfile } from '../db/schema'

/** An upload that belongs to one of the signed-in user's profiles, or a 404. */
export async function requireOwnExtra(event: H3Event): Promise<ExtraProfile> {
  const user = await requireUser(event)
  const id = await getIdParam(event)
  const [row] = await db.select({ extra: schema.extraProfile })
    .from(schema.extraProfile)
    .innerJoin(schema.profile, eq(schema.profile.id, schema.extraProfile.profileId))
    .where(and(eq(schema.extraProfile.id, id), eq(schema.profile.userId, user.id)))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Upload not found' })
  return row.extra
}

/** A profile's uploads, oldest first. */
export function listExtras(profileId: number, { enabledOnly = false } = {}): Promise<ExtraProfile[]> {
  return db.select()
    .from(schema.extraProfile)
    .where(and(
      eq(schema.extraProfile.profileId, profileId),
      enabledOnly
        ? eq(schema.extraProfile.enabled, true)
        : undefined,
    ))
    .orderBy(asc(schema.extraProfile.id))
}

/** What the API returns for an upload: its payloads instead of the raw XML. */
export function toExtraSummary(row: ExtraProfile): ExtraProfileSummary {
  return {
    id: row.id,
    profileId: row.profileId,
    name: row.name,
    fileName: row.fileName,
    enabled: row.enabled,
    excludedPayloadUuids: row.excludedPayloadUuids,
    payloads: summarizePayloads(row.plistXml),
  }
}
