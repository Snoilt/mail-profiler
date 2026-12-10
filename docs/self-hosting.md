# Self-hosting

## Deploy

Every push to `main` builds `ghcr.io/snoilt/mail-profiler` for amd64 and arm64 (tags `latest` and
`sha-<commit>`; a `v1.2.3` git tag also publishes `1.2.3` and `1.2`), after lint, typecheck and tests pass.
`compose.yaml` pulls that image and publishes the web UI on port 3000:

```bash
cp .env.example .env   # fill in BETTER_AUTH_SECRET and BETTER_AUTH_URL
docker compose up -d
```

Open `BETTER_AUTH_URL` and create the first account right away: until then, whoever opens the page first claims it.

The container refuses to start in production without a 32+ character `BETTER_AUTH_SECRET` and a valid
`BETTER_AUTH_URL`. It runs as a non-root user (UID 1000) with a read-only filesystem and no capabilities.

**Data:** the SQLite database lives in `/data`. `compose.yaml` uses a named volume; for a folder on the host, mount
e.g. `/path/to/mail-profiler:/data` and make it owned by UID 1000. Migrations run automatically on start. Back it
up while the container is stopped, or with `sqlite3 mail-profiler.db ".backup backup.db"`.

**Komodo, Portainer, Dockge and similar:** create a stack from `compose.yaml` and put the `.env` values in the
stack's environment. To redeploy when `latest` changes, turn on the tool's image update polling (in Komodo: "poll
for updates" / auto update). The image is public, so no registry account is needed.

## Reverse proxy

For access from outside your network, put the app behind any reverse proxy with HTTPS (Caddy, nginx, Traefik,
Nginx Proxy Manager, Pangolin, …) and set `BETTER_AUTH_URL` to the public URL, e.g. `https://mail.example.com`.
`BETTER_AUTH_URL` must match the URL users open exactly: the app rejects changes from any other origin.

- **Proxy on the same host:** publish the port as `127.0.0.1:3000:3000` so the app is reachable only through the
  proxy, and point the proxy at `localhost:3000`.
- **Proxy in Docker:** drop `ports`, put the app on the proxy's network and point the proxy at
  `http://mail-profiler:3000`.

Sign-in is rate limited per client IP, taken from `X-Forwarded-For`, which reverse proxies set. If more than one
proxy sits in front of the app (a CDN in front of your proxy, say), list the outer ones' ranges in
`TRUSTED_PROXIES`; otherwise all clients share one limit.

## How sign-in works

By default the app has its own login page: email and password, handled by Better Auth.
Passwords are stored as scrypt hashes; sign-in is rate limited; sessions last 7 days.

- The **first account** can always be created on the login page (not with header auth). After that, creating
  accounts is turned off unless `ALLOW_SIGNUP=true`.
- Every account gets its own private list of profiles. There are no admins.

### Header auth (single sign-on)

Optional. If your reverse proxy signs users in and passes their identity on as headers, the app can use that
instead of its own passwords. It is built for [Pangolin](https://github.com/fosrl/pangolin), which sends
`Remote-Email` and `Remote-Name` after its SSO login; other proxies that set an email header work too (set the
header names below).

Set `ENABLE_HEADER_AUTH=true`. A user is created on first visit; if an account with that email already exists,
that account is used. The login page stays available for signing in with a password, but never creates accounts
while header auth is on (a password sign-up does not prove the email, so it could claim the account an SSO user
later lands in). The sign-out button is hidden, since the proxy would sign you straight back in.

> [!IMPORTANT]
> With header auth on, anyone who can send those headers to the app becomes any user they name. So:
>
> - **Only the proxy may reach the app.** Publish the port as `127.0.0.1:3000:3000` (proxy on the host) or not at
>   all (proxy in Docker), never as `3000:3000`.
> - **Require SSO for every request** on the proxy. In Pangolin: SSO only on the resource, no shareable links, PIN
>   codes, passwords or email codes, and no rules that bypass auth. Those let a visitor through without a signed-in
>   user, and the app then sees only the headers the visitor sent.
> - **Check once that the proxy drops forged headers.** Sign out (or use a private window) and run:
>
>   ```bash
>   curl -s -o /dev/null -w '%{http_code}\n' -H 'Remote-Email: someone@example.com' https://mail.example.com/api/me
>   ```
>
>   Anything but `401` (or a redirect to the proxy's login) means the app is not protected.
>
> `PROXY_SECRET_HEADER`/`PROXY_SECRET` help only with proxies that add the header after authentication. Pangolin
> adds custom headers to every request on the resource, authenticated or not, so they do not help there.

With Pangolin, create an HTTPS resource on the site whose Newt can reach the app, pointing at the app's address
(e.g. `localhost:3000` when Newt runs on the host), give your users access to it, then turn on header auth.

If you do not need single sign-on, leave header auth off: the app's own login page is the safer default.

## Configuration

| Variable | Default | |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | | Required. At least 32 random characters, e.g. `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | | Required. The URL users open, exactly. |
| `ALLOW_SIGNUP` | `false` | Anyone may create an account. The first account can always be created. Ignored with header auth. |
| `ENABLE_HEADER_AUTH` | `false` | Sign in from the proxy's headers. Only when nothing else can reach the app. |
| `PANGOLIN_EMAIL_HEADER` / `_NAME_HEADER` | `remote-email` / `remote-name` | Header names to read with header auth (any proxy). |
| `PROXY_SECRET_HEADER`, `PROXY_SECRET` | | With header auth, if both set: headers are ignored unless this header has this value. Does not replace SSO on the proxy. |
| `TRUSTED_PROXIES` | | Comma-separated IPs/CIDRs of extra proxies in front of yours, for the sign-in rate limit. |
| `PROFILE_IDENTIFIER` | `local.mail-profiler` | Reverse-DNS prefix for identifiers inside profiles. |
| `DATABASE_PATH` | `.data/mail-profiler.db` (`/data/mail-profiler.db` in Docker) | |

Principal URLs for CalDAV/CardDAV may contain `{email}` and `{username}`, which are filled in per user.
