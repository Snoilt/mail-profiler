import type { AccountInput } from './profile'

export interface ProviderPreset {
  id: ProviderId
  label: string
  icon: string
  /** Shown after the preset is applied. */
  note: string
  values: Partial<AccountInput>
}

export const providerPresets: ProviderPreset[] = [
  {
    id: 'gmail',
    label: 'Gmail / Google Workspace',
    icon: 'i-simple-icons-gmail',
    note: 'Adds the device\'s built-in Google account. After installing, the device asks you to sign in with Google; no app password needed. Mail, calendar and contacts are then switched on in the account\'s settings.',
    values: {
      mailType: 'google',
      caldavEnabled: false,
      carddavEnabled: false,
    },
  },
]
