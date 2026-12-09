/** An address set up by an uploaded file, shown like the profile's own addresses. */
export interface UploadedAddress {
  email: string
  extra: ExtraProfileSummary
  /** The file's payloads for this address: mail, calendar, contacts… */
  payloads: PayloadSummary[]
  /** Services that are switched on, such as "IMAP/SMTP" or "Calendar". */
  services: string[]
}

/** The addresses inside a profile's enabled uploads, one entry per file and address. */
export function uploadedAddresses(extras: ExtraProfileSummary[]): UploadedAddress[] {
  return extras
    .filter(extra => extra.enabled)
    .flatMap((extra) => {
      const byEmail = new Map<string, UploadedAddress>()
      for (const p of extra.payloads) {
        if (!p.email) continue
        const row = byEmail.get(p.email) ?? {
          email: p.email,
          extra,
          payloads: [],
          services: [],
        }
        row.payloads.push(p)
        if (p.service && !extra.excludedPayloadUuids.includes(p.uuid) && !row.services.includes(p.service)) {
          row.services.push(p.service)
        }
        byEmail.set(p.email, row)
      }
      return [
        ...byEmail.values(),
      ]
    })
}

/** The page of an uploaded address. */
export function uploadedAddressUrl(profileId: number, a: { extra: { id: number }, email: string }): string {
  return `/profiles/${profileId}/uploads/${a.extra.id}/${encodeURIComponent(a.email)}`
}

/** The page of an uploaded file. */
export function uploadUrl(profileId: number, extra: { id: number }): string {
  return `/profiles/${profileId}/uploads/${extra.id}`
}

const payloadLabels: Record<string, { label: string, icon: string }> = {
  'com.apple.mail.managed': { label: 'Mail', icon: 'i-lucide-mail' },
  'com.apple.eas.account': { label: 'Exchange', icon: 'i-lucide-mail' },
  'com.apple.google-oauth': { label: 'Google account', icon: 'i-simple-icons-google' },
  'com.apple.caldav.account': { label: 'Calendar', icon: 'i-lucide-calendar' },
  'com.apple.carddav.account': { label: 'Contacts', icon: 'i-lucide-contact' },
  'com.apple.wifi.managed': { label: 'Wi-Fi', icon: 'i-lucide-wifi' },
  'com.apple.vpn.managed': { label: 'VPN', icon: 'i-lucide-shield' },
  'com.apple.security.root': { label: 'Certificate', icon: 'i-lucide-badge-check' },
  'com.apple.security.pkcs1': { label: 'Certificate', icon: 'i-lucide-badge-check' },
  'com.apple.security.pem': { label: 'Certificate', icon: 'i-lucide-badge-check' },
  'com.apple.security.pkcs12': { label: 'Identity', icon: 'i-lucide-key-round' },
  'com.apple.dnsSettings.managed': { label: 'DNS', icon: 'i-lucide-globe' },
  'com.apple.webClip.managed': { label: 'Web clip', icon: 'i-lucide-bookmark' },
}

/** A short name and icon for a payload, e.g. "Wi-Fi". */
export function payloadLabel(p: { type: string, service?: string | null }): { label: string, icon: string } {
  const known = payloadLabels[p.type]
  return {
    label: p.service ?? known?.label ?? p.type.replace(/^com\.apple\./, ''),
    icon: known?.icon ?? 'i-lucide-settings',
  }
}

/** Uploads to list as files: those with more than addresses in them, or switched off as a whole. */
export function uploadsToList(extras: ExtraProfileSummary[]): ExtraProfileSummary[] {
  return extras.filter(e => !e.enabled || e.payloads.some(p => !p.email))
}
