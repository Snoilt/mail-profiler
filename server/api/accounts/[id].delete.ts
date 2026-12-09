export default defineEventHandler(async (event) => {
  const account = await requireOwnAccount(event)
  await db.delete(schema.mailAccount).where(eq(schema.mailAccount.id, account.id))
  return { ok: true }
})
