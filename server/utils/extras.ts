import type { H3Event } from 'h3'

/** An upload that belongs to one of the signed-in user's profiles, or a 404. */
export async function requireOwnExtra(event: H3Event) {
  const user = await requireUser(event)
  const id = Number(getRouterParam(event, 'id'))
  const [row] = await db.select({ extra: schema.extraProfile })
    .from(schema.extraProfile)
    .innerJoin(schema.profile, eq(schema.profile.id, schema.extraProfile.profileId))
    .where(and(eq(schema.extraProfile.id, id), eq(schema.profile.userId, user.id)))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Upload not found' })
  return row.extra
}
