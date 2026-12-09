declare module 'h3' {
  interface H3EventContext {
    /** Set by `resolveUser`: the signed-in user, or null when there is none. */
    user?: CurrentUser | null
  }
}

export {}
