import type { BetterAuthPlugin } from 'better-auth'
import type { H3Event } from 'h3'
import process from 'node:process'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthEndpoint } from 'better-auth/api'
import { setSessionCookie } from 'better-auth/cookies'

export interface ProxyIdentity {
  email: string
  name: string
  role: string
}

/**
 * Reads the identity Pangolin forwards for an authenticated user.
 * Returns null when the request did not come through Pangolin as a known user.
 */
export function readProxyIdentity(headers: Headers): ProxyIdentity | null {
  if (config.proxySecretHeader && config.proxySecret) {
    if (headers.get(config.proxySecretHeader) !== config.proxySecret) return null
  }

  const email = headers.get(config.headers.email)?.trim().toLowerCase()
  if (!email || !email.includes('@')) return config.devUser

  return {
    email,
    name: headers.get(config.headers.name)?.trim() ?? '',
    role: headers.get(config.headers.role)?.trim() ?? '',
  }
}

/**
 * Better Auth plugin that turns Pangolin's forwarded identity into a session.
 * There is no password: whoever Pangolin let through is who they say they are,
 * which is why the app must only be reachable through Pangolin.
 */
function pangolin() {
  return {
    id: 'pangolin',
    endpoints: {
      pangolinSignIn: createAuthEndpoint('/pangolin/sign-in', { method: 'POST' }, async (ctx) => {
        const identity = ctx.headers
          ? readProxyIdentity(ctx.headers)
          : null
        if (!identity) throw new APIError('UNAUTHORIZED', { message: 'No identity from Pangolin' })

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

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: { enabled: false },
  session: {
    expiresIn: 60 * 60 * 24, // 1 day; Pangolin re-establishes it on the next visit anyway
    updateAge: 60 * 60,
  },
  plugins: [
    pangolin(),
  ],
})

export interface CurrentUser {
  id: string
  email: string
  name: string
  isAdmin: boolean
}

/**
 * Returns the signed-in user for this request, creating a Better Auth session
 * from the Pangolin headers when there is none or it belongs to someone else.
 */
export async function resolveUser(event: H3Event): Promise<CurrentUser | null> {
  if (event.context.user !== undefined) return event.context.user

  const headers = event.headers
  const identity = readProxyIdentity(headers)
  if (!identity) {
    event.context.user = null
    return null
  }

  let user: { id: string, email: string, name: string } | undefined
  const current = await auth.api.getSession({ headers })
  if (current && current.user.email.toLowerCase() === identity.email) {
    user = current.user
  }
  else {
    const res = await auth.api.pangolinSignIn({ headers, returnHeaders: true })
    for (const cookie of res.headers.getSetCookie())
      appendResponseHeader(event, 'set-cookie', cookie)
    user = res.response.user
  }

  const isAdmin = config.adminEmails.includes(identity.email)
    || (!!identity.role && config.adminRoles.includes(identity.role.toLowerCase()))

  event.context.user = {
    id: user.id,
    email: user.email,
    name: user.name,
    isAdmin,
  }
  return event.context.user
}

export async function requireUser(event: H3Event): Promise<CurrentUser> {
  const user = await resolveUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Not signed in through Pangolin' })
  return user
}

export async function requireAdmin(event: H3Event): Promise<CurrentUser> {
  const user = await requireUser(event)
  if (!user.isAdmin) throw createError({ statusCode: 403, statusMessage: 'Admins only' })
  return user
}

declare module 'h3' {
  interface H3EventContext {
    user?: CurrentUser | null
  }
}
