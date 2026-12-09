import { domainInput } from '#shared/domain'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const data = await readValidatedBody(event, domainInput.parse)
  const existing = await db.select({ id: schema.domain.id }).from(schema.domain).where(eq(schema.domain.domain, data.domain))
  if (existing.length) throw createError({ statusCode: 409, statusMessage: `${data.domain} already exists` })
  const [row] = await db.insert(schema.domain).values(data).returning()
  return row
})
