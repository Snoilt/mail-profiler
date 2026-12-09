/**
 * Security headers on every response, and a same-origin check on requests
 * that change data. Better Auth checks the origin of its own endpoints; this
 * covers the app's API, whose session cookie is SameSite=Lax and so is still
 * sent by sibling sites on the same domain (other apps behind Pangolin).
 */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export default defineEventHandler((event) => {
  setResponseHeaders(event, {
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'same-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'cross-origin-opener-policy': 'same-origin',
    'content-security-policy': 'frame-ancestors \'none\'; base-uri \'self\'; object-src \'none\'; form-action \'self\'',
    ...(config.publicOrigin?.startsWith('https:')
      ? { 'strict-transport-security': 'max-age=31536000' }
      : {}),
  })

  if (SAFE_METHODS.has(event.method)) return
  if (!event.path.startsWith('/api/') || event.path.startsWith('/api/auth/')) return
  if (!isSameOrigin(event.headers)) throw createError({ statusCode: 403, statusMessage: 'Cross-site request refused' })
})

/**
 * Browsers send Sec-Fetch-Site and Origin with every state-changing request.
 * A request with neither did not come from a browser, so it carries no
 * cookies a third-party page could have made it send.
 */
function isSameOrigin(headers: Headers): boolean {
  const site = headers.get('sec-fetch-site')
  if (site) return site === 'same-origin' || site === 'none'
  const origin = headers.get('origin')
  if (!origin) return true
  return !!config.publicOrigin && origin === config.publicOrigin
}
