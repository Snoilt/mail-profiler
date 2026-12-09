const MAX_SIZE = 5 * 1024 * 1024

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const form = await readMultipartFormData(event)
  const file = form?.find(f => f.name === 'file' && f.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Attach a .mobileconfig file' })
  if (file.data.length > MAX_SIZE) throw createError({ statusCode: 413, statusMessage: 'File is larger than 5 MB' })

  const field = (n: string) => form!.find(f => f.name === n)?.data.toString('utf8').trim() || ''
  const domainIdRaw = field('domainId')
  const domainId = domainIdRaw
    ? Number(domainIdRaw)
    : null

  let plistXml: string
  try {
    plistXml = normalizeUploadedProfile(file.data)
  }
  catch (err) {
    if (err instanceof ProfileParseError) throw createError({ statusCode: 422, statusMessage: err.message })
    throw err
  }

  const name = field('name') || profileDisplayName(plistXml) || file.filename!
  const [row] = await db.insert(schema.extraProfile).values({
    name,
    fileName: file.filename!,
    domainId,
    plistXml,
  }).returning()

  const { plistXml: _xml, ...rest } = row!
  return {
    ...rest,
    payloads: summarizePayloads(plistXml),
  }
})
