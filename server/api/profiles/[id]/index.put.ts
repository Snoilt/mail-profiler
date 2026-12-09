export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  const data = await readValidatedBody(event, profileInputSchema.parse)
  return updateProfile(p, data)
})
