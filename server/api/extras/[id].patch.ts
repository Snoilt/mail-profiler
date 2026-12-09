export default defineEventHandler(async (event) => {
  const extra = await requireOwnExtra(event)
  const data = await readValidatedBody(event, extraProfileUpdateSchema.parse)
  const [row] = await db.update(schema.extraProfile).set(data).where(eq(schema.extraProfile.id, extra.id)).returning()
  return toExtraSummary(row!)
})
