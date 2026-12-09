import { extraProfileUpdate } from '#shared/profile'

export default defineEventHandler(async (event) => {
  const extra = await requireOwnExtra(event)
  const data = await readValidatedBody(event, extraProfileUpdate.parse)
  const [row] = await db.update(schema.extraProfile).set(data).where(eq(schema.extraProfile.id, extra.id)).returning()
  return withoutXml(row!)
})
