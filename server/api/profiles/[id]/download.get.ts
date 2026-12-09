export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  const xml = await generateProfile(p)
  if (getQuery(event).view !== undefined) {
    setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
    return xml
  }
  setResponseHeaders(event, {
    'content-type': 'application/x-apple-aspen-config; charset=utf-8',
    'content-disposition': `attachment; filename="${profileFileName(p)}"`,
    'cache-control': 'no-store',
  })
  return xml
})
