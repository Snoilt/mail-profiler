import { z } from 'zod'

const hostname = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9.-]+$/, 'Only a hostname, without https:// or a path')

const optionalHost = hostname.or(z.literal('')).nullish().transform(v => v || null)
const port = z.coerce.number<number | string>().int().min(1).max(65535).nullish()
const optionalUrl = z.string().trim().max(500).nullish().transform(v => v || null)
const optionalText = z.string().trim().max(200).nullish().transform(v => v || null)

export const mailTypes = ['imap', 'exchange', 'google', 'none'] as const satisfies readonly MailType[]

/** One email address with its servers, as the form sends it. */
export const accountInputSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    description: optionalText,
    senderName: optionalText,
    username: optionalText,
    mailType: z.enum(mailTypes),

    imapHost: optionalHost,
    imapPort: port,
    imapSsl: z.boolean(),
    smtpHost: optionalHost,
    smtpPort: port,
    smtpSsl: z.boolean(),

    exchangeHost: optionalHost,
    exchangeSsl: z.boolean(),

    caldavEnabled: z.boolean(),
    caldavHost: optionalHost,
    caldavPort: port,
    caldavSsl: z.boolean(),
    caldavPrincipalUrl: optionalUrl,

    carddavEnabled: z.boolean(),
    carddavHost: optionalHost,
    carddavPort: port,
    carddavSsl: z.boolean(),
    carddavPrincipalUrl: optionalUrl,
  })
  .superRefine((d, ctx) => {
    function need(cond: boolean, path: string, message = 'Required') {
      if (cond) {
        ctx.addIssue({
          code: 'custom',
          path: [path],
          message,
        })
      }
    }
    if (d.mailType === 'imap') {
      need(!d.imapHost, 'imapHost')
      need(!d.imapPort, 'imapPort')
      need(!d.smtpHost, 'smtpHost')
      need(!d.smtpPort, 'smtpPort')
    }
    need(d.mailType === 'exchange' && !d.exchangeHost, 'exchangeHost')
    need(d.caldavEnabled && !d.caldavHost, 'caldavHost')
    need(d.carddavEnabled && !d.carddavHost, 'carddavHost')
  })

/** A profile's own settings as the form sends them; its addresses are saved one at a time. */
export const profileInputSchema = z.object({
  name: z.string().trim().min(1, 'Required').max(100),
  organization: optionalText,
})

export type AccountInput = z.input<typeof accountInputSchema>
export type AccountOutput = z.output<typeof accountInputSchema>
export type ProfileInput = z.input<typeof profileInputSchema>
export type ProfileOutput = z.output<typeof profileInputSchema>

/** The form's starting values for a new email address. */
export function defaultAccountInput(senderName = ''): AccountInput {
  return {
    email: '',
    description: '',
    senderName,
    username: '',
    mailType: 'imap',
    imapHost: '',
    imapPort: 993,
    imapSsl: true,
    smtpHost: '',
    smtpPort: 587,
    smtpSsl: true,
    exchangeHost: '',
    exchangeSsl: true,
    caldavEnabled: false,
    caldavHost: '',
    caldavPort: 443,
    caldavSsl: true,
    caldavPrincipalUrl: '',
    carddavEnabled: false,
    carddavHost: '',
    carddavPort: 443,
    carddavSsl: true,
    carddavPrincipalUrl: '',
  }
}

/** The form's starting values for a new profile. */
export function defaultProfileInput(): ProfileInput {
  return {
    name: '',
    organization: '',
  }
}

/** The form fields of a saved profile. */
export function toProfileInput(profile: { name: string, organization: string | null }): ProfileInput {
  return {
    name: profile.name,
    organization: profile.organization ?? '',
  }
}

/** The form fields of a saved address; empty fields become '' so inputs stay controlled. */
export function toAccountInput(account: { [K in keyof AccountInput]: unknown }): AccountInput {
  const keys = Object.keys(accountInputSchema.shape) as (keyof AccountInput)[]
  return Object.fromEntries(keys.map(k => [k, account[k] ?? ''])) as AccountInput
}

export const extraProfileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  enabled: z.boolean().optional(),
  excludedPayloadUuids: z.array(z.string().max(100)).max(1000).optional(),
})

export type ExtraProfileUpdate = z.input<typeof extraProfileUpdateSchema>
