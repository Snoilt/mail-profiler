# Mail Profiler

A self-hosted service that hands out Apple configuration profiles (`.mobileconfig`) to set up
mail, calendar and contacts on iPhone, iPad and Mac in one tap.

- **Users** sign in with email and password (or through Pangolin, see below) and create as many profiles as they like. Each profile holds one or more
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

By default, like Paperless, the app has its own login page: email and password, handled by Better Auth.
Passwords are stored as scrypt hashes; sign-in is rate limited; sessions last 7 days.

- The **first account** can always be created on the login page. After that, creating accounts is turned off
  unless `ALLOW_SIGNUP=true`. Create your own account right after the first start.
- Every account gets its own private list of profiles. There are no admins.

### Header auth (Pangolin)

Set `ENABLE_HEADER_AUTH=true` (the counterpart of Paperless's `PAPERLESS_ENABLE_HTTP_REMOTE_USER`) to sign users in
from the `Remote-Email` and `Remote-Name` headers Pangolin forwards. A user is created on first visit; if
an account with that email already exists, that account is used. The login page stays available for requests
without the headers, and the sign-out button is hidden, since Pangolin would sign you straight back in.

> [!IMPORTANT]
> With header auth on, anyone who can reach the app directly can send those headers themselves and become any
> user. Never publish the container's port; only Pangolin may talk to it. `compose.yaml` therefore exposes no
> port and joins an external `pangolin` network. For extra safety, set `PROXY_SECRET_HEADER` and
> `PROXY_SECRET` and have your proxy add that header.

## Deploy

```bash
cp .env.example .env   # fill in BETTER_AUTH_SECRET and BETTER_AUTH_URL
docker compose up -d --build
```

Then, in Pangolin:

1. Create a resource pointing at `http://mail-profiler:3000` (adjust the network name in `compose.yaml` to the
   one your Pangolin stack uses).
2. Either open the app and create the first account, or enable SSO on the resource, give your users access and
   set `ENABLE_HEADER_AUTH=true`.

The SQLite database lives in the `data` volume. Migrations run automatically on start.

## Configuration

| Variable | Default | |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | | Required. At least 32 random characters. |
| `BETTER_AUTH_URL` | | Public URL users open. |
| `ALLOW_SIGNUP` | `false` | Anyone may create an account. The first account can always be created. |
| `ENABLE_HEADER_AUTH` | `false` | Sign in from the proxy's headers. Only when nothing else can reach the app. |
| `PANGOLIN_EMAIL_HEADER` / `_NAME_HEADER` | `remote-email` / `remote-name` | Header names to read. |
| `PROXY_SECRET_HEADER`, `PROXY_SECRET` | | With header auth, if both set: headers are ignored unless this header has this value. |
| `PROFILE_IDENTIFIER` | `local.mail-profiler` | Reverse-DNS prefix for identifiers inside profiles. |
| `DATABASE_PATH` | `.data/mail-profiler.db` (`/data/mail-profiler.db` in Docker) | |

Principal URLs for CalDAV/CardDAV may contain `{email}` and `{username}`, which are filled in per user.

## Development

```bash
bun install
cp .env.example .env
bun run dev            # then create the first account on the login page
```

To try header auth without Pangolin, set `ENABLE_HEADER_AUTH=true` and `DEV_USER_EMAIL`. `DEV_USER_EMAIL` is
ignored when `NODE_ENV=production`.

```bash
bun test           # profile generation and upload parsing
bun run lint       # @antfu/eslint-config with eslint-plugin-vaaski
bun run typecheck
bun run db:generate  # after changing server/db/schema/
```
