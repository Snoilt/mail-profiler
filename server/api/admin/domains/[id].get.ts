export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  const [row] = await db.select().from(schema.domain).where(eq(schema.domain.id, id))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Domain not found' })
  return row
})
