import type { H3Event } from 'h3'
import process from 'node:process'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'

export async function hasUsers(): Promise<boolean> {
  const [row] = await db.select({
    n: count(),
  }).from(schema.user)
  return !!row?.n
}

/**
 * Whether the login page may create an account now: the first one, or any with
 * ALLOW_SIGNUP. Never with header auth: accounts are matched to Pangolin users by
 * email, and a password sign-up does not prove the address, so it could claim
 * the account a Pangolin user would later be signed in to.
 */
export async function canSignUp(): Promise<boolean> {
  if (config.headerAuth) return false
  return config.allowSignUp || !(await hasUsers())
}

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    ipAddress: {
      trustedProxies: config.trustedProxies,
    },
  },
  rateLimit: {
    // On in production by default; sign-in and sign-up get stricter limits.
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 3 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === '/sign-up/email' && !(await canSignUp())) throw new APIError('FORBIDDEN', { message: 'Creating accounts is turned off. Ask whoever runs this app for one.' })
    }),
  },
  plugins: [
    pangolinAuthPlugin(),
  ],
})

/**
 * Returns the signed-in user for this request, or null. With header auth on,
 * a session is created from the proxy's headers when there is none or it
 * belongs to someone else. The result is cached on the event.
 */
export async function resolveUser(event: H3Event): Promise<CurrentUser | null> {
  if (event.context.user !== undefined) return event.context.user

  const headers = event.headers
  const current = await auth.api.getSession({ headers })
  const identity = config.headerAuth
    ? readProxyIdentity(headers)
    : null

  let user = current?.user ?? null
  if (identity && user?.email.toLowerCase() !== identity.email) {
    const res = await auth.api.pangolinSignIn({ headers, returnHeaders: true })
    for (const cookie of res.headers.getSetCookie())
      appendResponseHeader(event, 'set-cookie', cookie)
    user = res.response.user
  }

  return event.context.user = user && { id: user.id, email: user.email, name: user.name }
}

/** The signed-in user, or a 401. */
export async function requireUser(event: H3Event): Promise<CurrentUser> {
  const user = await resolveUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Not signed in' })
  return user
}
