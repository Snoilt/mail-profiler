# Development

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
