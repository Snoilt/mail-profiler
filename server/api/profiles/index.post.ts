export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const data = await readValidatedBody(event, profileInputSchema.parse)
  return createProfile(user.id, data)
})
