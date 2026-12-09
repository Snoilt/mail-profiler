import { z } from 'zod'

/** Shows the profile a given address would receive, without downloading it on a device. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { email, name } = await getValidatedQuery(event, z.object({
    email: z.string().trim().toLowerCase().email(),
    name: z.string().trim().optional(),
  }).parse)

  const d = await findDomainFor(email)
  if (!d) throw createError({ statusCode: 404, statusMessage: `No configuration for ${email.split('@')[1]}` })

  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return generateProfile(d, { email, name: name ?? '' })
})
