import { profileInput } from '#shared/profile'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const data = await readValidatedBody(event, profileInput.parse)
  const [row] = await db.insert(schema.profile).values({ ...data, userId: user.id }).returning()
  return row
})
