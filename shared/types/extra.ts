/** One payload inside an uploaded profile. */
export interface PayloadSummary {
  uuid: string
  type: string
  displayName: string
  identifier: string
  /** The email address this payload sets up, for mail, calendar and contacts accounts. */
  email: string | null
  /** Short label such as "IMAP/SMTP" or "Calendar", for account payloads. */
  service: string | null
  /** The server an account payload connects to, if it names one. */
  host: string | null
}

/** An uploaded profile merged into one of the user's profiles, without its XML. */
export interface ExtraProfileSummary {
  id: number
  profileId: number
  name: string
  fileName: string
  enabled: boolean
  excludedPayloadUuids: string[]
  payloads: PayloadSummary[]
}
