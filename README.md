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
  optionally single sign-on through a reverse proxy such as Pangolin.
- **No secrets in the file:** profiles are built on each download, never stored, and the device asks for the
  password during install.

Made this tool on a whim using Claude.

## Supported architectures

`ghcr.io/snoilt/mail-profiler:latest` is a multi-arch image; Docker pulls the right one for your host.

| Architecture | Available |
| --- | --- |
| x86-64 | ✅ |
| arm64 | ✅ |

## Usage

First generate a secret for `BETTER_AUTH_SECRET` and paste it in place of `change-me-to-32-random-characters`
below:

```bash
openssl rand -base64 32
```

### docker compose (recommended)

```yaml
services:
  mail-profiler:
    image: ghcr.io/snoilt/mail-profiler:latest
    container_name: mail-profiler
    environment:
      - BETTER_AUTH_SECRET=change-me-to-32-random-characters
      - BETTER_AUTH_URL=http://192.168.1.10:3000
    volumes:
      - /path/to/mail-profiler:/data
    ports:
      - 3000:3000
    restart: unless-stopped
```

The [compose.yaml](compose.yaml) in this repository is the same with an `.env` file and a hardened container
(read-only filesystem, no capabilities):

```bash
cp .env.example .env   # set BETTER_AUTH_SECRET and BETTER_AUTH_URL
docker compose up -d
```

### docker cli

```bash
docker run -d \
  --name=mail-profiler \
  -e BETTER_AUTH_SECRET=change-me-to-32-random-characters \
  -e BETTER_AUTH_URL=http://192.168.1.10:3000 \
  -p 3000:3000 \
  -v /path/to/mail-profiler:/data \
  --restart unless-stopped \
  ghcr.io/snoilt/mail-profiler:latest
```

## Parameters

| Parameter | Function |
| --- | --- |
| `-p 3000:3000` | Web UI. |
| `-e BETTER_AUTH_SECRET` | Required. At least 32 random characters, e.g. `openssl rand -base64 32`. |
| `-e BETTER_AUTH_URL` | Required. The URL users open, exactly: `http://192.168.1.10:3000`, or `https://mail.example.com` behind a reverse proxy. |
| `-e ALLOW_SIGNUP=true` | Optional. Let anyone create an account; by default only the first account can be created. |
| `-v /data` | The SQLite database. A host folder must be writable by UID 1000. |

All options, including single sign-on, are listed in the [self-hosting guide](docs/self-hosting.md#configuration).

## Application setup

Open the web UI at `BETTER_AUTH_URL` and **create the first account right away**: until then, whoever opens the
page first claims it. Then add a profile, its addresses, and download the `.mobileconfig` on the device.

To reach it from outside your network, put it behind any reverse proxy (Caddy, nginx, Traefik, Nginx Proxy
Manager, Pangolin, …) with HTTPS and set `BETTER_AUTH_URL` to the public URL. Optionally, users can be signed in
by the proxy's single sign-on instead of a password: see [header auth](docs/self-hosting.md#header-auth-single-sign-on).

## Updating

```bash
docker compose pull && docker compose up -d
```

Database migrations run automatically on start. Back up the `/data` folder first.

## See it in action

![Walking through a profile: a Gmail address, an IMAP address with calendar, and an Exchange address and Wi-Fi from an uploaded file](docs/demo.gif)

## More

- [Self-hosting](docs/self-hosting.md): reverse proxy, single sign-on (e.g. Pangolin), Komodo, all settings
- [Development](docs/development.md): local setup, tests, database migrations

Built with Nuxt 4, Nuxt UI, Drizzle + SQLite and Better Auth, running on Bun.

## License

[MIT](LICENSE). To report a security problem, see [SECURITY.md](SECURITY.md).
