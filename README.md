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

- The **first account** can always be created on the login page (not with header auth). After that, creating accounts is turned off
  unless `ALLOW_SIGNUP=true`. Create your own account right after the first start.
- Every account gets its own private list of profiles. There are no admins.

### Header auth (Pangolin)

Set `ENABLE_HEADER_AUTH=true` (the counterpart of Paperless's `PAPERLESS_ENABLE_HTTP_REMOTE_USER`) to sign users in
from the `Remote-Email` and `Remote-Name` headers Pangolin forwards. A user is created on first visit; if
an account with that email already exists, that account is used. The login page stays available for signing in
with a password, but never creates accounts while header auth is on (a password sign-up does not prove the email,
so it could claim the account a Pangolin user later lands in). The sign-out button is hidden, since Pangolin
would sign you straight back in.

> [!IMPORTANT]
> With header auth on, anyone who can send those headers to the app becomes any user they name. So:
>
> - **Never publish the container's port.** `compose.yaml` exposes none; only Newt may reach the app.
> - **Use only Pangolin SSO on the resource**: no shareable links, PIN codes, passwords or email codes, and no
>   rules that bypass auth. Those let a visitor through without a Pangolin user, and the app then sees only the
>   headers the visitor sent.
> - **Check once that Pangolin drops forged headers** (below). `PROXY_SECRET_HEADER`/`PROXY_SECRET` do not help
>   here: Pangolin adds custom headers to every request on the resource, authenticated or not.

If you do not need SSO sign-in, leave header auth off: the app's own login page is the safer default.

## Deploy

Every push to `main` builds `ghcr.io/snoilt/mail-profiler` for amd64 and arm64 (tags `latest` and
`sha-<commit>`; a `v1.2.3` git tag also publishes `1.2.3` and `1.2`), after lint, typecheck and tests pass.
`compose.yaml` pulls that image. On the local server, next to Newt:

```bash
cp .env.example .env   # fill in BETTER_AUTH_SECRET and BETTER_AUTH_URL
docker compose up -d
```

**Komodo:** create a Stack from `compose.yaml` and put the `.env` values in the Stack's environment. The package
is private while the repository is: add a registry account in Komodo for `ghcr.io` with your GitHub username and a
classic personal access token with only `read:packages`, and select it on the Stack. Turn on the Stack's
"poll for updates" / auto update to redeploy when `latest` changes.

The container refuses to start in production without a 32+ character `BETTER_AUTH_SECRET` and a valid
`BETTER_AUTH_URL`. It runs as a non-root user with a read-only filesystem and no capabilities.

Then, in Pangolin:

1. Put Newt on the same Docker network as the app (`pangolin` in `compose.yaml`; adjust the name) and create
   an HTTPS resource on that site pointing at `http://mail-profiler:3000`.
2. Open the app right away and create the first account: until then, whoever opens the page first claims it.
   Keeping Pangolin SSO on the resource closes that window.
3. Optionally give your users access on the resource and set `ENABLE_HEADER_AUTH=true` (see above).

With header auth on, check that a forged header does not get through. Sign out of Pangolin (or use a private
window) and run:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -H 'Remote-Email: someone@example.com' https://mail-setup.example.com/api/me
```

Anything but `401` (or a redirect to Pangolin's login) means the resource is not protected by SSO.

Sign-in is rate limited per client IP, taken from `X-Forwarded-For`, which Pangolin's Traefik sets. If something
else sits in front of Pangolin (Cloudflare, say), list its ranges in `TRUSTED_PROXIES`; otherwise all clients share
one limit.

The SQLite database lives in the `data` volume. Migrations run automatically on start. Back it up while the
container is stopped, or with `sqlite3 mail-profiler.db ".backup backup.db"`.

## Configuration

| Variable | Default | |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | | Required. At least 32 random characters. |
| `BETTER_AUTH_URL` | | Public URL users open. |
| `ALLOW_SIGNUP` | `false` | Anyone may create an account. The first account can always be created. Ignored with header auth. |
| `ENABLE_HEADER_AUTH` | `false` | Sign in from the proxy's headers. Only when nothing else can reach the app. |
| `PANGOLIN_EMAIL_HEADER` / `_NAME_HEADER` | `remote-email` / `remote-name` | Header names to read. |
| `PROXY_SECRET_HEADER`, `PROXY_SECRET` | | With header auth, if both set: headers are ignored unless this header has this value. Does not replace SSO on the resource. |
| `TRUSTED_PROXIES` | | Comma-separated IPs/CIDRs of proxies in front of Pangolin, for the sign-in rate limit. |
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
