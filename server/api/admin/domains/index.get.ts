export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  return db.select().from(schema.domain).orderBy(asc(schema.domain.domain))
})
