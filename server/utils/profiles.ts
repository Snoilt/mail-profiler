import type { Domain } from '../db/schema'
import type { ProfileUser } from './mobileconfig'

export async function findDomainFor(email: string): Promise<Domain | undefined> {
  const name = email.split('@')[1]?.toLowerCase()
  if (!name) return undefined
  const [d] = await db.select().from(schema.domain).where(eq(schema.domain.domain, name)).limit(1)
  return d
}

/** Builds the profile for one user, merging every enabled upload for all domains or this one. */
export async function generateProfile(d: Domain, user: ProfileUser): Promise<string> {
  const extras = await db.select()
    .from(schema.extraProfile)
    .where(and(
      eq(schema.extraProfile.enabled, true),
      or(isNull(schema.extraProfile.domainId), eq(schema.extraProfile.domainId, d.id)),
    ))
    .orderBy(asc(schema.extraProfile.id))

  return buildProfile(d, user, extras, config.profileIdentifier)
}

export function profileFileName(d: Domain): string {
  return `${d.domain.replace(/[^\w.-]/g, '_')}.mobileconfig`
}
