import type { H3Event } from 'h3'
import type { ExtraProfile, MailAccount, Profile } from '../db/schema'
import type { ProfileSettings } from './mobileconfig/accounts'

/** A profile with its email addresses, in order. */
export type ProfileWithAccounts = Profile & { accounts: MailAccount[] }

/** A profile owned by the signed-in user, or a 404 (also for other users' profiles). */
export async function requireOwnProfile(event: H3Event): Promise<ProfileWithAccounts> {
  const user = await requireUser(event)
  const id = await getIdParam(event)
  const row = await db.query.profile.findFirst({
    where: and(eq(schema.profile.id, id), eq(schema.profile.userId, user.id)),
    with: {
      accounts: {
        orderBy: asc(schema.mailAccount.position),
      },
    },
  })
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Profile not found' })
  return row
}

/** Creates a profile, still without email addresses. */
export async function createProfile(userId: string, data: ProfileOutput): Promise<ProfileWithAccounts> {
  const [row] = await db.insert(schema.profile).values({ ...data, userId }).returning()
  return { ...row!, accounts: [] }
}

/** Changes a profile's own settings; its addresses are left alone. */
export async function updateProfile(p: ProfileWithAccounts, data: ProfileOutput): Promise<ProfileWithAccounts> {
  const [row] = await db.update(schema.profile).set(data).where(eq(schema.profile.id, p.id)).returning()
  return { ...row!, accounts: p.accounts }
}

/** The user's profiles for the list page, sorted by name. */
export async function listProfileSummaries(userId: string): Promise<ProfileSummary[]> {
  const rows = await db.query.profile.findMany({
    where: eq(schema.profile.userId, userId),
    orderBy: asc(schema.profile.name),
    with: {
      accounts: {
        orderBy: asc(schema.mailAccount.position),
      },
    },
  })
  const extras = await db.select({ extra: schema.extraProfile })
    .from(schema.extraProfile)
    .innerJoin(schema.profile, eq(schema.profile.id, schema.extraProfile.profileId))
    .where(and(eq(schema.profile.userId, userId), eq(schema.extraProfile.enabled, true)))
  const uploadsByProfile = Map.groupBy(extras.map(e => e.extra), e => e.profileId)
  return rows.map(p => toProfileSummary(p, uploadsByProfile.get(p.id) ?? []))
}

export function toProfileSummary(p: ProfileWithAccounts, uploads: ExtraProfile[]): ProfileSummary {
  const uploadCount = uploads.length
  const services: string[] = []
  const add = (label: string, n: number) => {
    if (n) {
      services.push(n > 1
        ? `${n}× ${label}`
        : label)
    }
  }
  const countWhere = (test: (a: MailAccount) => boolean) => p.accounts.filter(test).length
  add('IMAP/SMTP', countWhere(a => a.mailType === 'imap'))
  add('Exchange', countWhere(a => a.mailType === 'exchange'))
  add('Google account', countWhere(a => a.mailType === 'google'))
  add('Calendar', countWhere(a => a.caldavEnabled))
  add('Contacts', countWhere(a => a.carddavEnabled))
  if (uploadCount) {
    services.push(`${uploadCount} upload${uploadCount === 1
      ? ''
      : 's'}`)
  }
  return {
    id: p.id,
    name: p.name,
    emails: [
      ...new Set([
        ...p.accounts.map(a => a.email),
        ...uploads.flatMap(uploadedEmails),
      ]),
    ],
    accounts: p.accounts.map(a => ({ id: a.id, email: a.email })),
    services,
  }
}

/** The addresses an enabled upload sets up, leaving out excluded payloads. */
function uploadedEmails(extra: ExtraProfile): string[] {
  const excluded = new Set(extra.excludedPayloadUuids)
  return summarizePayloads(extra.plistXml)
    .filter(p => p.email && !excluded.has(p.uuid))
    .map(p => p.email!)
}

/** The .mobileconfig XML for a profile, with its enabled uploads merged in. */
export async function generateMobileconfig(p: ProfileSettings): Promise<string> {
  const extras = await listExtras(p.id, { enabledOnly: true })
  return buildProfile(p, extras, config.profileIdentifier)
}

/** The .mobileconfig XML for one address of a profile, without its uploads. */
export function generateAccountMobileconfig(p: Profile, account: MailAccount): string {
  return buildAccountProfile(p, account.id, account, config.profileIdentifier)
}

export function mobileconfigFileName(p: Pick<Profile, 'name'>): string {
  return `${p.name.replace(/[^\w.@-]/g, '_')}.mobileconfig`
}
