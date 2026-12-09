export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  const rows = await db.select().from(schema.extraProfile).where(eq(schema.extraProfile.profileId, p.id)).orderBy(asc(schema.extraProfile.id))
  return rows.map(withoutXml)
})
