export default defineEventHandler(async (event) => {
  const extra = await requireOwnExtra(event)
  await db.delete(schema.extraProfile).where(eq(schema.extraProfile.id, extra.id))
  return { ok: true }
})
