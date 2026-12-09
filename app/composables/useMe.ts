export interface Me {
  user: { id: string, email: string, name: string, isAdmin: boolean }
  domain: string
  configured: boolean
  accountDescription: string | null
}

export function useMe() {
  return useFetch<Me>('/api/me', { key: 'me' })
}
