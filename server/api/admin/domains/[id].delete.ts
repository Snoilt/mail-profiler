export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  await db.delete(schema.domain).where(eq(schema.domain.id, id))
  return { ok: true }
})
