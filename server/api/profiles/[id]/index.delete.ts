export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  await db.delete(schema.profile).where(eq(schema.profile.id, p.id))
  return { ok: true }
})
