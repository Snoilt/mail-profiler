import { count } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const rows = await db.select().from(schema.profile).where(eq(schema.profile.userId, user.id)).orderBy(asc(schema.profile.name))
  const counts = await db.select({
    profileId: schema.extraProfile.profileId,
    n: count(),
  })
    .from(schema.extraProfile)
    .innerJoin(schema.profile, eq(schema.profile.id, schema.extraProfile.profileId))
    .where(and(eq(schema.profile.userId, user.id), eq(schema.extraProfile.enabled, true)))
    .groupBy(schema.extraProfile.profileId)
  const byProfile = new Map(counts.map(c => [c.profileId, c.n]))
  return rows.map(p => profileSummary(p, byProfile.get(p.id) ?? 0))
})
