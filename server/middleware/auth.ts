/**
 * Signs the user in from the Pangolin headers on every page and API request,
 * so the session cookie is set on the first page load.
 */
export default defineEventHandler(async (event) => {
  const path = event.path
  if (path.startsWith('/_nuxt/') || path.startsWith('/api/auth/') || path.startsWith('/__nuxt') || path === '/favicon.ico') return
  await resolveUser(event)
})
