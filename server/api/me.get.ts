export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const domainName = user.email.split('@')[1]!
  const [match] = await db.select({ id: schema.domain.id, accountDescription: schema.domain.accountDescription })
    .from(schema.domain)
    .where(eq(schema.domain.domain, domainName))
    .limit(1)

  return {
    user,
    domain: domainName,
    configured: !!match,
    accountDescription: match?.accountDescription ?? null,
  }
})
