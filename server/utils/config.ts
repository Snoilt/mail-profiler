import process from 'node:process'

const isProduction = process.env.NODE_ENV === 'production'

function flag(value: string | undefined): boolean {
  return ['1', 'true', 'yes', 'on'].includes(value?.trim().toLowerCase() ?? '')
}

export const config = {
  isProduction,
  databasePath: process.env.DATABASE_PATH ?? '.data/mail-profiler.db',

  /**
   * Anyone may create an account on the login page. Off by default: only the
   * very first account can be created there, the rest need this flag.
   */
  allowSignUp: flag(process.env.ALLOW_SIGNUP),

  /**
   * Sign users in from the identity headers a reverse proxy such as Pangolin adds,
   * like Paperless's PAPERLESS_ENABLE_HTTP_REMOTE_USER. Off by default, because it
   * is only safe when nothing but the proxy can reach the app.
   */
  headerAuth: flag(process.env.ENABLE_HEADER_AUTH),

  /** Header names the proxy forwards for an authenticated user. */
  headers: {
    email: (process.env.PANGOLIN_EMAIL_HEADER ?? 'remote-email').toLowerCase(),
    name: (process.env.PANGOLIN_NAME_HEADER ?? 'remote-name').toLowerCase(),
  },

  /**
   * Optional extra check for header auth that a request came through the proxy:
   * if both are set, the headers are ignored unless this header has this value.
   */
  proxySecretHeader: process.env.PROXY_SECRET_HEADER?.toLowerCase() || null,
  proxySecret: process.env.PROXY_SECRET || null,

  /** Development only, with header auth: act as this user when no header is present. */
  devUser: isProduction
    ? null
    : process.env.DEV_USER_EMAIL
      ? { email: process.env.DEV_USER_EMAIL, name: process.env.DEV_USER_NAME ?? '' }
      : null,

  /** Reverse-DNS prefix for PayloadIdentifier values in generated profiles. */
  profileIdentifier: process.env.PROFILE_IDENTIFIER ?? 'local.mail-profiler',
}
