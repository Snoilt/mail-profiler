import type { MailAccount, Profile } from '../../db/schema'
import type { Payload } from './plist'
import { uuidV5 } from './uuid'

/** The fields of one email address the generator needs. */
export type AccountSettings = Omit<MailAccount, 'id' | 'profileId' | 'position' | 'createdAt' | 'updatedAt'>

/** The fields of a profile the generator needs, with its addresses in order. */
export type ProfileSettings = Pick<Profile, 'id' | 'userId' | 'name' | 'organization'> & {
  accounts: AccountSettings[]
}

/**
 * Builds the payloads of one email address. Passwords are never included.
 *
 * `uuidSeed` and `baseId` must be unique to the profile: iOS refuses a profile
 * whose payload UUID or identifier is already installed from another profile.
 */
export function buildAccountPayloads(d: AccountSettings, uuidSeed: string, baseId: string): Payload[] {
  const login = d.username || d.email
  const name = d.description || d.email
  const accountId = `${baseId}.${d.email.replace(/[^\w-]/g, '_')}`
  const payloads: Payload[] = []

  function common(kind: string, type: string, displayName: string): Payload {
    return {
      PayloadType: type,
      PayloadVersion: 1,
      PayloadIdentifier: `${accountId}.${kind}`,
      PayloadUUID: uuidV5(`${uuidSeed}:${d.email}:${kind}`),
      PayloadDisplayName: displayName,
    }
  }

  if (d.mailType === 'imap' && d.imapHost && d.smtpHost) {
    payloads.push({
      ...common('mail', 'com.apple.mail.managed', `${name} (Mail)`),
      EmailAccountDescription: name,
      EmailAccountName: d.senderName || d.email,
      EmailAccountType: 'EmailTypeIMAP',
      EmailAddress: d.email,
      IncomingMailServerAuthentication: 'EmailAuthPassword',
      IncomingMailServerHostName: d.imapHost,
      IncomingMailServerPortNumber: d.imapPort ?? 993,
      IncomingMailServerUseSSL: d.imapSsl,
      IncomingMailServerUsername: login,
      OutgoingMailServerAuthentication: 'EmailAuthPassword',
      OutgoingMailServerHostName: d.smtpHost,
      OutgoingMailServerPortNumber: d.smtpPort ?? 587,
      OutgoingMailServerUseSSL: d.smtpSsl,
      OutgoingMailServerUsername: login,
      OutgoingPasswordSameAsIncomingPassword: true,
    })
  }

  if (d.mailType === 'exchange' && d.exchangeHost) {
    payloads.push({
      ...common('exchange', 'com.apple.eas.account', `${name} (Exchange)`),
      EmailAddress: d.email,
      Host: d.exchangeHost,
      SSL: d.exchangeSsl,
      UserName: login,
    })
  }

  // The device's built-in Google account. iOS asks the user to sign in with
  // Google (OAuth) once the profile is installed, so no app password is needed.
  // Only the address in EmailAddress may sign in to it.
  if (d.mailType === 'google') {
    payloads.push({
      ...common('google', 'com.apple.google-oauth', `${name} (Google)`),
      AccountDescription: name,
      AccountName: d.senderName || d.email,
      EmailAddress: d.email,
    })
  }

  if (d.caldavEnabled && d.caldavHost) {
    payloads.push({
      ...common('caldav', 'com.apple.caldav.account', `${name} (Calendar)`),
      CalDAVAccountDescription: name,
      CalDAVHostName: d.caldavHost,
      CalDAVPort: d.caldavPort ?? (d.caldavSsl ? 443 : 80),
      CalDAVUseSSL: d.caldavSsl,
      CalDAVUsername: login,
      ...(d.caldavPrincipalUrl
        ? {
            CalDAVPrincipalURL: expand(d.caldavPrincipalUrl, d.email, login),
          }
        : {}),
    })
  }

  if (d.carddavEnabled && d.carddavHost) {
    payloads.push({
      ...common('carddav', 'com.apple.carddav.account', `${name} (Contacts)`),
      CardDAVAccountDescription: name,
      CardDAVHostName: d.carddavHost,
      CardDAVPort: d.carddavPort ?? (d.carddavSsl ? 443 : 80),
      CardDAVUseSSL: d.carddavSsl,
      CardDAVUsername: login,
      ...(d.carddavPrincipalUrl
        ? {
            CardDAVPrincipalURL: expand(d.carddavPrincipalUrl, d.email, login),
          }
        : {}),
    })
  }

  return payloads
}

/** Replaces {email} and {username} placeholders in principal URLs. */
function expand(template: string, email: string, login: string): string {
  return template
    .replaceAll('{email}', encodeURIComponent(email))
    .replaceAll('{username}', encodeURIComponent(login))
}
