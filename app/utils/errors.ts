/**
 * The most useful message of a `$fetch` error: the server's statusMessage if there is one,
 * or Better Auth's message.
 */
export function errorMessage(err: unknown): string | undefined {
  const e = err as { data?: { statusMessage?: string, message?: string }, message?: string } | null | undefined
  return e?.data?.statusMessage ?? e?.data?.message ?? e?.message
}
