/** What the login page should offer. Public: it is read before anyone is signed in. */
export default defineEventHandler(async () => {
  const [row] = await db.select({
    n: count(),
  }).from(schema.user)
  return {
    firstAccount: !row?.n,
    signUp: await canSignUp(),
  }
})
