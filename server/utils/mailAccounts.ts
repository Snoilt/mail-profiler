import type { H3Event } from 'h3'
import type { MailAccount } from '../db/schema'

/** An address in one of the signed-in user's profiles, or a 404. */
export async function requireOwnAccount(event: H3Event): Promise<MailAccount> {
  const user = await requireUser(event)
  const id = await getIdParam(event)
  const [row] = await db.select({ account: schema.mailAccount })
    .from(schema.mailAccount)
    .innerJoin(schema.profile, eq(schema.profile.id, schema.mailAccount.profileId))
    .where(and(eq(schema.mailAccount.id, id), eq(schema.profile.userId, user.id)))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Email address not found' })
  return row.account
}

/** Adds an address at the end of a profile's list. */
export async function addAccount(profileId: number, data: AccountOutput): Promise<MailAccount> {
  await assertUniqueEmail(profileId, data.email)
  const [last] = await db.select({ position: schema.mailAccount.position })
    .from(schema.mailAccount)
    .where(eq(schema.mailAccount.profileId, profileId))
    .orderBy(desc(schema.mailAccount.position))
    .limit(1)
  const [row] = await db.insert(schema.mailAccount).values({
    ...data,
    profileId,
    position: last
      ? last.position + 1
      : 0,
  }).returning()
  return row!
}

export async function updateAccount(account: MailAccount, data: AccountOutput): Promise<MailAccount> {
  await assertUniqueEmail(account.profileId, data.email, account.id)
  const [row] = await db.update(schema.mailAccount).set(data).where(eq(schema.mailAccount.id, account.id)).returning()
  return row!
}

/** The device cannot hold the same address twice, and payload UUIDs derive from it. */
async function assertUniqueEmail(profileId: number, email: string, exceptId?: number): Promise<void> {
  const [taken] = await db.select({ id: schema.mailAccount.id })
    .from(schema.mailAccount)
    .where(and(
      eq(schema.mailAccount.profileId, profileId),
      eq(schema.mailAccount.email, email),
      exceptId === undefined
        ? undefined
        : ne(schema.mailAccount.id, exceptId),
    ))
  if (taken) throw createError({ statusCode: 409, statusMessage: 'This address is already in the profile' })
}
