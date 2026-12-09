export default defineNuxtRouteMiddleware(async () => {
  const me = await $fetch<Me>('/api/me').catch(() => null)
  if (!me?.user.isAdmin) return navigateTo('/')
})
