/** Where a profile's .mobileconfig is downloaded; `view` shows it as text instead. */
export function profileDownloadUrl(id: number, { view = false } = {}): string {
  return `/api/profiles/${id}/download${view ? '?view' : ''}`
}

/** Where a .mobileconfig with just one of a profile's addresses is downloaded. */
export function accountDownloadUrl(id: number, { view = false } = {}): string {
  return `/api/accounts/${id}/download${view ? '?view' : ''}`
}

/** A `?redirect=` value if it is a path on this site, otherwise the home page. */
export function safeRedirect(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')
    ? value
    : '/'
}
