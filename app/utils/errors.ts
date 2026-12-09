/** The most useful message of a `$fetch` error: the server's statusMessage if there is one. */
export function errorMessage(err: unknown): string | undefined {
  const e = err as { data?: { statusMessage?: string }, message?: string } | null | undefined
  return e?.data?.statusMessage ?? e?.message
}
