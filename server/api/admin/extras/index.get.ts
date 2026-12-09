export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const rows = await db.select().from(schema.extraProfile).orderBy(asc(schema.extraProfile.id))
  return rows.map(({ plistXml, ...row }) => ({
    ...row,
    payloads: summarizePayloads(plistXml),
  }))
})
