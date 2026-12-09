import { domainInput } from '#shared/domain'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  const data = await readValidatedBody(event, domainInput.parse)
  const clash = await db.select({ id: schema.domain.id }).from(schema.domain).where(eq(schema.domain.domain, data.domain))
  if (clash.some(c => c.id !== id)) throw createError({ statusCode: 409, statusMessage: `${data.domain} already exists` })
  const [row] = await db.update(schema.domain).set(data).where(eq(schema.domain.id, id)).returning()
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Domain not found' })
  return row
})
