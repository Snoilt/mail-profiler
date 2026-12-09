export interface Me {
  user: CurrentUser
  /** False with header auth, where the proxy would sign the user straight back in. */
  canSignOut: boolean
}

/** The signed-in user, or null. Loaded by the auth route middleware. */
export function useMe() {
  return useState<Me | null>('me', () => null)
}

/** Asks the server who is signed in. */
export async function loadMe(): Promise<Me | null> {
  const me = useMe()
  try {
    me.value = await $fetch<Me>('/api/me')
  }
  catch {
    me.value = null
  }
  return me.value
}

/** Signs out and goes to the login page. */
export async function signOut() {
  await $fetch('/api/auth/sign-out', { method: 'POST', body: {} })
  useMe().value = null
  clearNuxtData()
  await navigateTo('/login')
}
