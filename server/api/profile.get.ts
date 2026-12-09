export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const d = await findDomainFor(user.email)
  if (!d) throw createError({ statusCode: 404, statusMessage: `No configuration for ${user.email.split('@')[1]}` })

  const xml = await generateProfile(d, { email: user.email, name: user.name })

  setResponseHeaders(event, {
    'content-type': 'application/x-apple-aspen-config; charset=utf-8',
    'content-disposition': `attachment; filename="${profileFileName(d)}"`,
    'cache-control': 'no-store',
  })
  return xml
})
