import type { ProfileInput } from './profile'

export interface ProviderPreset {
  id: string
  label: string
  icon: string
  /** Shown after the preset is applied. */
  note: string
  values: Partial<ProfileInput>
}

export const providerPresets: ProviderPreset[] = [
  {
    id: 'gmail',
    label: 'Gmail / Google Workspace',
    icon: 'i-simple-icons-gmail',
    note: 'Google only accepts an app password here, not the normal account password. The download page walks you through creating one. Calendar and contacts are left off: Google expects them to be added through the built-in Google account on the device.',
    values: {
      mailType: 'imap',
      imapHost: 'imap.gmail.com',
      imapPort: 993,
      imapSsl: true,
      smtpHost: 'smtp.gmail.com',
      smtpPort: 587,
      smtpSsl: true,
      caldavEnabled: false,
      carddavEnabled: false,
    },
  },
]

/** Which preset a saved profile matches, judged by its servers. */
export function detectProvider(d: { imapHost?: string | null, smtpHost?: string | null }): ProviderPreset['id'] | null {
  const hosts = [d.imapHost, d.smtpHost].map(h => h?.toLowerCase() ?? '')
  if (hosts.some(h => h.endsWith('gmail.com') || h.endsWith('googlemail.com'))) return 'gmail'
  return null
}
