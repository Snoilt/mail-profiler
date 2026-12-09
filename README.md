# Mail Profiler

A self-hosted service that hands out Apple configuration profiles (`.mobileconfig`) to set up
mail, calendar and contacts on iPhone, iPad and Mac in one tap.

- **Users** sign in through Pangolin and create as many profiles as they like. Each profile holds one or more
  email addresses, each with its servers: IMAP/SMTP, Exchange ActiveSync or a Google account, plus CalDAV and
  CardDAV. One download sets them all up.
- **Private:** a profile belongs to the user who created it; nobody else can see, download or change it.
- **Google accounts:** Gmail / Google Workspace profiles add the device's built-in Google account
  (`com.apple.google-oauth`). After installing, the device asks the user to sign in with Google; no app password.
- **Uploaded profiles** (Wi-Fi, VPN, certificates, …) can be merged into a profile, so a device installs one file.
  Signed uploads are accepted; their signature is removed.
- **No passwords in the file.** The device asks for the password (or a Google sign-in) during install. Profiles are built per request,
  never stored, and are unsigned.

Stack: Nuxt 4, Nuxt UI, Nitro (bun preset), Drizzle + SQLite (`bun:sqlite`), Better Auth.

## How sign-in works

Pangolin authenticates the user and forwards `Remote-Email` and `Remote-Name` to the app.
A small Better Auth plugin turns those headers into a session. There is no login screen, and every
Pangolin user who can reach the app gets their own private list of profiles.

> [!IMPORTANT]
> Anyone who can reach the app directly could send those headers themselves. Never publish the container's
> port; only Pangolin may talk to it. `compose.yaml` therefore exposes no port and joins an external
> `pangolin` network. For extra safety, set `PROXY_SECRET_HEADER` and `PROXY_SECRET` and have your proxy add
> that header.

## Deploy

```bash
cp .env.example .env   # fill in BETTER_AUTH_SECRET and BETTER_AUTH_URL
docker compose up -d --build
```

Then, in Pangolin:

1. Create a resource pointing at `http://mail-profiler:3000` (adjust the network name in `compose.yaml` to the
   one your Pangolin stack uses).
2. Enable SSO on the resource and give your users access.

The SQLite database lives in the `data` volume. Migrations run automatically on start.

## Configuration

| Variable | Default | |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | | Required. At least 32 random characters. |
| `BETTER_AUTH_URL` | | Public URL users open. |
| `PANGOLIN_EMAIL_HEADER` / `_NAME_HEADER` | `remote-email` / `remote-name` | Header names to read. |
| `PROXY_SECRET_HEADER`, `PROXY_SECRET` | | If both set, requests without this header and value are rejected. |
| `PROFILE_IDENTIFIER` | `local.mail-profiler` | Reverse-DNS prefix for identifiers inside profiles. |
| `DATABASE_PATH` | `.data/mail-profiler.db` (`/data/mail-profiler.db` in Docker) | |

Principal URLs for CalDAV/CardDAV may contain `{email}` and `{username}`, which are filled in per user.

## Development

```bash
bun install
cp .env.example .env   # set DEV_USER_EMAIL so you are signed in without Pangolin
bun run dev
```

`DEV_USER_EMAIL` is ignored when `NODE_ENV=production`.

```bash
bun test           # profile generation and upload parsing
bun run lint       # @antfu/eslint-config with eslint-plugin-vaaski
bun run typecheck
bun run db:generate  # after changing server/db/schema/
```
