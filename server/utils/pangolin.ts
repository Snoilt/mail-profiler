import type { BetterAuthPlugin } from 'better-auth'
import { APIError, createAuthEndpoint } from 'better-auth/api'
import { setSessionCookie } from 'better-auth/cookies'

export interface ProxyIdentity {
  email: string
  name: string
}

/**
 * Reads the identity Pangolin forwards for an authenticated user.
 * Returns null when the request did not come through Pangolin as a known user.
 */
export function readProxyIdentity(headers: Headers): ProxyIdentity | null {
  if (!config.headerAuth) return null
  if (config.proxySecretHeader && config.proxySecret) {
    if (headers.get(config.proxySecretHeader) !== config.proxySecret) return null
  }

  const email = headers.get(config.headers.email)?.trim().toLowerCase()
  if (!email || !email.includes('@')) return config.devUser

  return {
    email,
    name: headers.get(config.headers.name)?.trim() ?? '',
  }
}

/**
 * Better Auth plugin that turns Pangolin's forwarded identity into a session,
 * when ENABLE_HEADER_AUTH is set. There is no password: whoever Pangolin let
 * through is who they say they are, which is why the app must then only be
 * reachable through Pangolin. With the flag off the endpoint always refuses.
 */
export function pangolinAuthPlugin() {
  return {
    id: 'pangolin',
    endpoints: {
      pangolinSignIn: createAuthEndpoint('/pangolin/sign-in', { method: 'POST' }, async (ctx) => {
        const identity = ctx.headers
          ? readProxyIdentity(ctx.headers)
          : null
        if (!identity) throw new APIError('UNAUTHORIZED', { message: 'No identity from the proxy' })

        const adapter = ctx.context.internalAdapter
        const name = identity.name || identity.email.split('@')[0]!
        const found = await adapter.findUserByEmail(identity.email)
        let user = found?.user
        if (!user) user = await adapter.createUser({ email: identity.email, name, emailVerified: true }, { method: 'pangolin' })
        else if (identity.name && user.name !== identity.name) user = await adapter.updateUser(user.id, { name: identity.name })

        const session = await adapter.createSession(user.id)
        await setSessionCookie(ctx, { session, user })
        return ctx.json({ user })
      }),
    },
  } satisfies BetterAuthPlugin
}
