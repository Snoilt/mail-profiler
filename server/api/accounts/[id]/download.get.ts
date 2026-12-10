/** A .mobileconfig with just this address; `?view` shows it as plain text instead of downloading it. */
export default defineEventHandler(async (event) => {
  const account = await requireOwnAccount(event)
  const [p] = await db.select().from(schema.profile).where(eq(schema.profile.id, account.profileId))
  if (!p) throw createError({ statusCode: 404, statusMessage: 'Profile not found' })
  const xml = generateAccountMobileconfig(p, account)
  setResponseHeader(event, 'cache-control', 'no-store')
  if (getQuery(event).view !== undefined) {
    setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  }
  else {
    setResponseHeaders(event, {
      'content-type': 'application/x-apple-aspen-config; charset=utf-8',
      'content-disposition': `attachment; filename="${mobileconfigFileName({ name: account.email })}"`,
    })
  }
  return xml
})
