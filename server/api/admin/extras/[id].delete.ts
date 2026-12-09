export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  await db.delete(schema.extraProfile).where(eq(schema.extraProfile.id, id))
  return { ok: true }
})
