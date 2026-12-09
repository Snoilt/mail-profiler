export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  const data = await readValidatedBody(event, accountInputSchema.parse)
  return addAccount(p.id, data)
})
