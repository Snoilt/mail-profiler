import type { H3Event } from 'h3'
import { z } from 'zod'

const idParams = z.object({
  id: z.coerce.number().int().positive(),
})

/** The numeric `[id]` route parameter, or a 400. */
export async function getIdParam(event: H3Event): Promise<number> {
  const { id } = await getValidatedRouterParams(event, idParams.parse)
  return id
}
