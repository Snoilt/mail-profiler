import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`).$onUpdate(() => new Date()),
}

// ---------------------------------------------------------------------------
// Better Auth tables
// ---------------------------------------------------------------------------

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  image: text('image'),
  ...timestamps,
})

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  token: text('token').notNull().unique(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  ...timestamps,
})

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp_ms' }),
  refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
  scope: text('scope'),
  password: text('password'),
  ...timestamps,
})

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  ...timestamps,
})

// ---------------------------------------------------------------------------
// App tables
// ---------------------------------------------------------------------------

/** Server settings for one mail domain. One account per domain. */
export const domain = sqliteTable('domain', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /** e.g. "example.com"; matched against the part after the @ in the user's email. */
  domain: text('domain').notNull().unique(),
  /** Shown as the account name on the device, e.g. "Example Mail". */
  accountDescription: text('account_description').notNull(),
  organization: text('organization'),
  /** Login name sent to the servers: the full address or only the part before the @. */
  usernameFormat: text('username_format', {
    enum: ['email', 'localpart'],
  }).notNull().default('email'),

  /** How mail is set up. IMAP and Exchange are exclusive so the mailbox is not added twice. */
  mailType: text('mail_type', {
    enum: ['imap', 'exchange', 'none'],
  }).notNull().default('imap'),

  imapHost: text('imap_host'),
  imapPort: integer('imap_port').default(993),
  imapSsl: integer('imap_ssl', { mode: 'boolean' }).notNull().default(true),
  smtpHost: text('smtp_host'),
  smtpPort: integer('smtp_port').default(587),
  smtpSsl: integer('smtp_ssl', { mode: 'boolean' }).notNull().default(true),

  exchangeHost: text('exchange_host'),
  exchangeSsl: integer('exchange_ssl', { mode: 'boolean' }).notNull().default(true),

  caldavEnabled: integer('caldav_enabled', { mode: 'boolean' }).notNull().default(false),
  caldavHost: text('caldav_host'),
  caldavPort: integer('caldav_port').default(443),
  caldavSsl: integer('caldav_ssl', { mode: 'boolean' }).notNull().default(true),
  caldavPrincipalUrl: text('caldav_principal_url'),

  carddavEnabled: integer('carddav_enabled', { mode: 'boolean' }).notNull().default(false),
  carddavHost: text('carddav_host'),
  carddavPort: integer('carddav_port').default(443),
  carddavSsl: integer('carddav_ssl', { mode: 'boolean' }).notNull().default(true),
  carddavPrincipalUrl: text('carddav_principal_url'),

  ...timestamps,
})

/**
 * An uploaded .mobileconfig whose payloads are merged into generated profiles.
 * Stored as the unsigned XML plist; the signature of a signed upload is dropped.
 */
export const extraProfile = sqliteTable('extra_profile', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  fileName: text('file_name').notNull(),
  /** null = merged into every domain's profile. */
  domainId: integer('domain_id').references(() => domain.id, { onDelete: 'cascade' }),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  /** The full profile as an XML plist. */
  plistXml: text('plist_xml').notNull(),
  /** PayloadUUIDs of payloads inside this upload that should be left out. */
  excludedPayloadUuids: text('excluded_payload_uuids', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  ...timestamps,
})

export type Domain = typeof domain.$inferSelect
export type NewDomain = typeof domain.$inferInsert
export type ExtraProfile = typeof extraProfile.$inferSelect
