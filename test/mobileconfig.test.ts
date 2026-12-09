import type { PlistObject, ProfileSettings } from '../server/utils/mobileconfig'
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'bun:test'
import { build, parse } from 'plist'
import { buildProfile, normalizeUploadedProfile, ProfileParseError, summarizePayloads, uuidV5 } from '../server/utils/mobileconfig'

const domain: ProfileSettings = {
  userId: 'u1',
  name: 'Example Mail',
  email: 'jo@example.com',
  senderName: 'Jo Doe',
  username: null,
  organization: 'Example Inc',
  mailType: 'imap',
  imapHost: 'imap.example.com',
  imapPort: 993,
  imapSsl: true,
  smtpHost: 'smtp.example.com',
  smtpPort: 587,
  smtpSsl: true,
  exchangeHost: null,
  exchangeSsl: true,
  caldavEnabled: true,
  caldavHost: 'dav.example.com',
  caldavPort: 443,
  caldavSsl: true,
  caldavPrincipalUrl: '/dav/principals/{email}/',
  carddavEnabled: true,
  carddavHost: 'dav.example.com',
  carddavPort: 443,
  carddavSsl: true,
  carddavPrincipalUrl: null,
}

const wifiProfile = build({
  PayloadType: 'Configuration',
  PayloadVersion: 1,
  PayloadIdentifier: 'com.example.wifi',
  PayloadUUID: '11111111-1111-1111-1111-111111111111',
  PayloadDisplayName: 'Office Wi-Fi',
  PayloadContent: [
    {
      PayloadType: 'com.apple.wifi.managed',
      PayloadVersion: 1,
      PayloadIdentifier: 'com.example.wifi.payload',
      PayloadUUID: '22222222-2222-2222-2222-222222222222',
      PayloadDisplayName: 'Office',
      SSID_STR: 'Office',
      PayloadCertificateUUID: '33333333-3333-3333-3333-333333333333',
    },
    {
      PayloadType: 'com.apple.security.root',
      PayloadVersion: 1,
      PayloadIdentifier: 'com.example.wifi.cert',
      PayloadUUID: '33333333-3333-3333-3333-333333333333',
      PayloadDisplayName: 'Root CA',
      PayloadContent: Buffer.from('not really a cert'),
    },
  ],
} as PlistObject)

function parseXml(xml: string) {
  return parse(xml) as any
}

describe('buildProfile', () => {
  it('builds mail, calendar and contacts payloads without a password', () => {
    const xml = buildProfile(domain, [], 'local.test')
    const p = parseXml(xml)
    expect(p.PayloadType).toBe('Configuration')
    expect(p.PayloadContent.map((c: any) => c.PayloadType)).toEqual([
      'com.apple.mail.managed',
      'com.apple.caldav.account',
      'com.apple.carddav.account',
    ])
    const mail = p.PayloadContent[0]
    expect(mail.IncomingMailServerUsername).toBe('jo@example.com')
    expect(mail.EmailAccountName).toBe('Jo Doe')
    expect(p.PayloadContent[1].CalDAVPrincipalURL).toBe('/dav/principals/jo%40example.com/')
    expect(xml).not.toMatch(/Password<\/key>\s*<string/)
  })

  it('is stable for the same user so reinstalling replaces the profile', () => {
    expect(buildProfile(domain, [], 'x')).toBe(buildProfile(domain, [], 'x'))
    expect(uuidV5('a')).toMatch(/^[0-9A-F]{8}-[0-9A-F]{4}-5[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/)
  })

  it('uses Exchange instead of IMAP and a custom username', () => {
    const p = parseXml(buildProfile({
      ...domain,
      mailType: 'exchange',
      exchangeHost: 'ex.example.com',
      username: 'jo',
      caldavEnabled: false,
      carddavEnabled: false,
    }, [], 'x'))
    expect(p.PayloadContent).toHaveLength(1)
    expect(p.PayloadContent[0].PayloadType).toBe('com.apple.eas.account')
    expect(p.PayloadContent[0].UserName).toBe('jo')
  })

  it('merges uploaded payloads, rewrites UUID references, honors exclusions and drops duplicates', () => {
    const extra = {
      name: 'wifi',
      plistXml: normalizeUploadedProfile(Buffer.from(wifiProfile)),
      excludedPayloadUuids: [],
    }
    const p = parseXml(buildProfile(domain, [extra, extra], 'x'))
    expect(p.PayloadContent).toHaveLength(5)
    const wifi = p.PayloadContent.find((c: any) => c.PayloadType === 'com.apple.wifi.managed')
    const cert = p.PayloadContent.find((c: any) => c.PayloadType === 'com.apple.security.root')
    expect(cert.PayloadUUID).not.toBe('33333333-3333-3333-3333-333333333333')
    expect(wifi.PayloadCertificateUUID).toBe(cert.PayloadUUID)
    expect(Buffer.from(cert.PayloadContent).toString()).toBe('not really a cert')

    const without = parseXml(buildProfile(domain, [
      {
        ...extra,
        excludedPayloadUuids: ['33333333-3333-3333-3333-333333333333'],
      },
    ], 'x'))
    expect(without.PayloadContent).toHaveLength(4)
  })
})

describe('several profiles for one person', () => {
  it('share no payload UUIDs or identifiers, so all of them can be installed', () => {
    const extra = {
      name: 'wifi',
      plistXml: normalizeUploadedProfile(Buffer.from(wifiProfile)),
      excludedPayloadUuids: [],
    }
    const a = parseXml(buildProfile(domain, [extra], 'x'))
    const b = parseXml(buildProfile({ ...domain, email: 'jo.work@example.com' }, [extra], 'x'))
    const ids = (p: any) => [
      p.PayloadUUID,
      p.PayloadIdentifier,
      ...p.PayloadContent.flatMap((c: any) => [c.PayloadUUID, c.PayloadIdentifier]),
    ]
    const shared = ids(a).filter(v => ids(b).includes(v))
    expect(shared).toEqual([])
  })
})

describe('normalizeUploadedProfile', () => {
  it('summarizes payloads', () => {
    const s = summarizePayloads(normalizeUploadedProfile(Buffer.from(wifiProfile)))
    expect(s.map(x => x.displayName)).toEqual(['Office', 'Root CA'])
  })

  it('rejects junk', () => {
    expect(() => normalizeUploadedProfile(Buffer.from('hello'))).toThrow(ProfileParseError)
  })

  it('unwraps a profile signed with openssl', () => {
    const dir = mkdtempSync(join(tmpdir(), 'mp-'))
    const run = (args: string[]) => execFileSync('openssl', args, { cwd: dir, stdio: 'pipe' })
    writeFileSync(join(dir, 'in.mobileconfig'), wifiProfile)
    run([
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      'k.pem',
      '-out',
      'c.pem',
      '-subj',
      '/CN=test',
      '-days',
      '1',
    ])
    run([
      'smime',
      '-sign',
      '-in',
      'in.mobileconfig',
      '-out',
      'signed.mobileconfig',
      '-signer',
      'c.pem',
      '-inkey',
      'k.pem',
      '-outform',
      'der',
      '-nodetach',
      '-binary',
    ])
    const xml = normalizeUploadedProfile(readFileSync(join(dir, 'signed.mobileconfig')))
    expect(summarizePayloads(xml)).toHaveLength(2)
  })
})
