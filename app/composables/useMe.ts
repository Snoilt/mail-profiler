export interface Me {
  user: { id: string, email: string, name: string }
}

export interface ProfileSummary {
  id: number
  name: string
  email: string
  services: string[]
  provider: 'gmail' | null
}

export function useMe() {
  return useFetch<Me>('/api/me', { key: 'me' })
}
