/** What the login page should offer. Public: it is read before anyone is signed in. */
export default defineEventHandler(async () => ({
  firstAccount: !config.headerAuth && !(await hasUsers()),
  signUp: await canSignUp(),
}))
