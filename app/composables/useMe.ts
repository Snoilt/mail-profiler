/** The signed-in user. Shared across the app under one key, so it is fetched once. */
export function useMe() {
  return useFetch('/api/me', { key: 'me' })
}
