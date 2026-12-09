export type MailType = 'imap' | 'exchange' | 'google' | 'none'

/** Providers with a preset; see `providerPresets`. */
export type ProviderId = 'gmail'

/** What the profile list shows; no server details needed there. */
export interface ProfileSummary {
  id: number
  name: string
  /** The profile's email addresses, in order. */
  emails: string[]
  /** Short labels such as "IMAP/SMTP", "Calendar" or "2 uploads". */
  services: string[]
}
