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

/** Saves which payloads of an upload are left out; returns the updated upload. */
export function saveExcludedPayloads(extraId: number, excludedPayloadUuids: string[]): Promise<ExtraProfileSummary> {
  return $fetch<ExtraProfileSummary>(`/api/extras/${extraId}`, {
    method: 'PATCH',
    body: { excludedPayloadUuids },
  })
}
