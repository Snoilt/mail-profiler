export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  // With header auth the proxy signs the user straight back in, so signing out here does nothing.
  return { user, canSignOut: !config.headerAuth }
})
