const MAX_SIZE = 5 * 1024 * 1024

/** Uploads a .mobileconfig (form field `file`) to merge into the profile. */
export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  // Refuse before buffering the body; the per-file check below catches chunked uploads.
  if (Number(getRequestHeader(event, 'content-length')) > MAX_SIZE + 64 * 1024) throw createError({ statusCode: 413, statusMessage: 'File is larger than 5 MB' })
  const form = await readMultipartFormData(event)
  const file = form?.find(f => f.name === 'file' && f.filename)
  if (!file?.filename) throw createError({ statusCode: 400, statusMessage: 'Attach a .mobileconfig file' })
  if (file.data.length > MAX_SIZE) throw createError({ statusCode: 413, statusMessage: 'File is larger than 5 MB' })

  let plistXml: string
  try {
    plistXml = normalizeUploadedProfile(file.data)
  }
  catch (err) {
    if (err instanceof ProfileParseError) throw createError({ statusCode: 422, statusMessage: err.message })
    throw err
  }

  const [row] = await db.insert(schema.extraProfile).values({
    profileId: p.id,
    name: profileDisplayName(plistXml) || file.filename,
    fileName: file.filename,
    plistXml,
  }).returning()
  return toExtraSummary(row!)
})
