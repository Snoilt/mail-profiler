import { relations, sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { mailTypes } from '../../../shared/utils/profile'
import { user } from './auth'
import { timestamps } from './columns'

/**
 * One .mobileconfig a user created. It sets up one or more email addresses,
 * see `mailAccount`. Only the owner can see, download or change it.
 */
export const profile = sqliteTable('profile', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  /** Shown as the profile name on the device, e.g. "Work mail". */
  name: text('name').notNull(),
  organization: text('organization'),
  ...timestamps,
})

/** One email address with its servers, inside a profile. */
export const mailAccount = sqliteTable('mail_account', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: integer('profile_id').notNull().references(() => profile.id, { onDelete: 'cascade' }),
  /** Order within the profile, from 0. */
  position: integer('position').notNull().default(0),
  email: text('email').notNull(),
  /** Shown as the account name on the device; the email address when empty. */
  description: text('description'),
  /** Sender name shown to recipients. */
  senderName: text('sender_name'),
  /** Login name for the servers; the email address when empty. */
  username: text('username'),

  /** How mail is set up. IMAP and Exchange are exclusive so the mailbox is not added twice. */
  mailType: text('mail_type', { enum: mailTypes }).notNull().default('imap'),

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
 * An uploaded .mobileconfig whose payloads are merged into one of the user's
 * profiles. Stored as the unsigned XML plist; a signature is dropped.
 */
export const extraProfile = sqliteTable('extra_profile', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: integer('profile_id').notNull().references(() => profile.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  fileName: text('file_name').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  /** The full uploaded profile as an XML plist. */
  plistXml: text('plist_xml').notNull(),
  /** PayloadUUIDs of payloads inside this upload that should be left out. */
  excludedPayloadUuids: text('excluded_payload_uuids', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  ...timestamps,
})

export const profileRelations = relations(profile, ({ many }) => ({
  accounts: many(mailAccount),
}))

export const mailAccountRelations = relations(mailAccount, ({ one }) => ({
  profile: one(profile, {
    fields: [mailAccount.profileId],
    references: [profile.id],
  }),
}))

export type Profile = typeof profile.$inferSelect
export type MailAccount = typeof mailAccount.$inferSelect
export type ExtraProfile = typeof extraProfile.$inferSelect
