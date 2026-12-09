/** The signed-in user, as the server resolves it from Pangolin's headers. */
export interface CurrentUser {
  id: string
  email: string
  name: string
}
