import { extraProfileUpdate } from '#shared/domain'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  const data = await readValidatedBody(event, extraProfileUpdate.parse)
  const [row] = await db.update(schema.extraProfile).set(data).where(eq(schema.extraProfile.id, id)).returning()
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Upload not found' })
  const { plistXml, ...rest } = row
  return {
    ...rest,
    payloads: summarizePayloads(plistXml),
  }
})
