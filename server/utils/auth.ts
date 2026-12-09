import type { H3Event } from 'h3'
import process from 'node:process'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'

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
    pangolinAuthPlugin(),
  ],
})

/**
 * Returns the signed-in user for this request, creating a Better Auth session
 * from the Pangolin headers when there is none or it belongs to someone else.
 * The result is cached on the event.
 */
export async function resolveUser(event: H3Event): Promise<CurrentUser | null> {
  if (event.context.user !== undefined) return event.context.user

  const headers = event.headers
  const identity = readProxyIdentity(headers)
  if (!identity) return event.context.user = null

  let user: CurrentUser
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

  return event.context.user = { id: user.id, email: user.email, name: user.name }
}

/** The signed-in user, or a 401. */
export async function requireUser(event: H3Event): Promise<CurrentUser> {
  const user = await resolveUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Not signed in through Pangolin' })
  return user
}
