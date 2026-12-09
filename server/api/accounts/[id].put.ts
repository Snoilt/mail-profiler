export default defineEventHandler(async (event) => {
  const account = await requireOwnAccount(event)
  const data = await readValidatedBody(event, accountInputSchema.parse)
  return updateAccount(account, data)
})
