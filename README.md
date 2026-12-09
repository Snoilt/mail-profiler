# Mail Profiler

**Set up mail, calendar and contacts on iPhone, iPad and Mac with one download.** Mail Profiler is a small
self-hosted web app that builds Apple configuration profiles (`.mobileconfig`) for your users, without ever
putting a password in the file.

![The profile list, showing a profile with a Gmail, an IMAP and an uploaded Exchange address](docs/screenshot.png)

- **Several addresses in one profile:** IMAP/SMTP, Exchange ActiveSync or a Google account, each with optional
  CalDAV and CardDAV.
- **Gmail without app passwords:** Google addresses use the device's built-in Google account; the device asks
  for a Google sign-in after install.
- **Merge existing profiles:** upload a Wi-Fi, VPN, certificate or work-mail `.mobileconfig` (signed is fine)
  and it is installed together with the rest.
- **Private per user:** everyone signs in and sees only their own profiles. Sign-in is email and password, or
  Pangolin SSO.
- **No secrets in the file:** profiles are built on each download, never stored, and the device asks for the
  password during install.

## Quick start

The image is published to `ghcr.io/snoilt/mail-profiler` for amd64 and arm64.

```bash
cp .env.example .env   # set BETTER_AUTH_SECRET (openssl rand -base64 32) and BETTER_AUTH_URL
docker compose up -d
```

Then open the app and create the first account right away. `compose.yaml` publishes no port: it expects Pangolin's
Newt on the same Docker network (other reverse proxies work too, see the guide). **[Self-hosting guide](docs/self-hosting.md)** covers Pangolin, Komodo,
configuration and the security rules for SSO header auth.

## See it in action

![Walking through a profile: a Gmail address, an IMAP address with calendar, and an Exchange address and Wi-Fi from an uploaded file](docs/demo.gif)

## More

- [Self-hosting](docs/self-hosting.md): deploy, Pangolin and Komodo, sign-in, configuration
- [Development](docs/development.md): local setup, tests, database migrations

Built with Nuxt 4, Nuxt UI, Drizzle + SQLite and Better Auth, running on Bun.

## License

[MIT](LICENSE). To report a security problem, see [SECURITY.md](SECURITY.md).
