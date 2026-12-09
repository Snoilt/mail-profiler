import process from 'node:process'

const isProduction = process.env.NODE_ENV === 'production'

export const config = {
  isProduction,
  databasePath: process.env.DATABASE_PATH ?? '.data/mail-profiler.db',

  /** Header names Pangolin forwards for an authenticated user. */
  headers: {
    email: (process.env.PANGOLIN_EMAIL_HEADER ?? 'remote-email').toLowerCase(),
    name: (process.env.PANGOLIN_NAME_HEADER ?? 'remote-name').toLowerCase(),
  },

  /**
   * Optional extra check that a request came through the proxy: if both are set,
   * every request must carry this header with this value.
   */
  proxySecretHeader: process.env.PROXY_SECRET_HEADER?.toLowerCase() || null,
  proxySecret: process.env.PROXY_SECRET || null,

  /** Development only: act as this user when no Pangolin header is present. */
  devUser: isProduction
    ? null
    : process.env.DEV_USER_EMAIL
      ? { email: process.env.DEV_USER_EMAIL, name: process.env.DEV_USER_NAME ?? '' }
      : null,

  /** Reverse-DNS prefix for PayloadIdentifier values in generated profiles. */
  profileIdentifier: process.env.PROFILE_IDENTIFIER ?? 'local.mail-profiler',
}
