/** The generated .mobileconfig; `?view` shows it as plain text instead of downloading it. */
export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  const xml = await generateMobileconfig(p)
  setResponseHeader(event, 'cache-control', 'no-store')
  if (getQuery(event).view !== undefined) {
    setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  }
  else {
    setResponseHeaders(event, {
      'content-type': 'application/x-apple-aspen-config; charset=utf-8',
      'content-disposition': `attachment; filename="${mobileconfigFileName(p)}"`,
    })
  }
  return xml
})
