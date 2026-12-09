export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  const rows = await listExtras(p.id)
  return rows.map(toExtraSummary)
})
