import { z } from 'zod'

const hostname = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9.-]+$/, 'Only a hostname, without https:// or a path')

const optionalHost = hostname.or(z.literal('')).nullish().transform(v => v || null)
const port = z.coerce.number<number | string>().int().min(1).max(65535).nullish()
const optionalUrl = z.string().trim().nullish().transform(v => v || null)

const optionalText = z.string().trim().max(200).nullish().transform(v => v || null)

export const profileInput = z
  .object({
    name: z.string().trim().min(1, 'Required').max(100),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    senderName: optionalText,
    organization: optionalText,
    username: optionalText,
    mailType: z.enum(['imap', 'exchange', 'none']),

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

export type ProfileInput = z.input<typeof profileInput>

export const extraProfileUpdate = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  enabled: z.boolean().optional(),
  excludedPayloadUuids: z.array(z.string()).optional(),
})

/** Summary of one payload inside an uploaded profile, for the admin UI. */
export interface PayloadSummary {
  uuid: string
  type: string
  displayName: string
  identifier: string
}
