import type { H3Event } from 'h3'
import type { Profile } from '../db/schema'
import { detectProvider } from '#shared/presets'

/** A profile owned by the signed-in user, or a 404 (also for other users' profiles). */
export async function requireOwnProfile(event: H3Event): Promise<Profile> {
  const user = await requireUser(event)
  const id = Number(getRouterParam(event, 'id'))
  const [row] = await db.select().from(schema.profile).where(and(eq(schema.profile.id, id), eq(schema.profile.userId, user.id)))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Profile not found' })
  return row
}

/** The .mobileconfig XML for a profile, with its enabled uploads merged in. */
export async function generateProfile(p: Profile): Promise<string> {
  const extras = await db.select().from(schema.extraProfile).where(and(eq(schema.extraProfile.profileId, p.id), eq(schema.extraProfile.enabled, true))).orderBy(asc(schema.extraProfile.id))
  return buildProfile(p, extras, config.profileIdentifier)
}

export function profileFileName(p: Profile): string {
  return `${p.email.replace(/[^\w.@-]/g, '_')}.mobileconfig`
}

/** What the profile list shows; no server details needed there. */
export function profileSummary(p: Profile, extraCount: number) {
  const services: string[] = []
  if (p.mailType === 'imap') services.push('IMAP/SMTP')
  if (p.mailType === 'exchange') services.push('Exchange')
  if (p.caldavEnabled) services.push('Calendar')
  if (p.carddavEnabled) services.push('Contacts')
  if (extraCount) {
    services.push(`${extraCount} upload${extraCount === 1
      ? ''
      : 's'}`)
  }
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    services,
    provider: detectProvider(p),
  }
}

export function withoutXml<T extends { plistXml: string }>(row: T) {
  const { plistXml, ...rest } = row
  return {
    ...rest,
    payloads: summarizePayloads(plistXml),
  }
}
