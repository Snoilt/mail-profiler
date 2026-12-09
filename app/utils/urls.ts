/** Where a profile's .mobileconfig is downloaded; `view` shows it as text instead. */
export function profileDownloadUrl(id: number, { view = false } = {}): string {
  return `/api/profiles/${id}/download${view ? '?view' : ''}`
}
