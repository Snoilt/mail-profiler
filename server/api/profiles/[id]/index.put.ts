import { profileInput } from '#shared/profile'

export default defineEventHandler(async (event) => {
  const p = await requireOwnProfile(event)
  const data = await readValidatedBody(event, profileInput.parse)
  const [row] = await db.update(schema.profile).set(data).where(eq(schema.profile.id, p.id)).returning()
  return row
})
