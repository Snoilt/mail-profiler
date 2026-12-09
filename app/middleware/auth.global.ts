/** Sends visitors who are not signed in to the login page, and signed-in ones away from it. */
export default defineNuxtRouteMiddleware(async (to) => {
  const me = useMe().value ?? await loadMe()
  if (to.path === '/login') {
    if (me) return navigateTo(safeRedirect(to.query.redirect))
    return
  }
  if (!me) {
    return navigateTo({
      path: '/login',
      query: to.fullPath === '/'
        ? {}
        : { redirect: to.fullPath },
    })
  }
})
