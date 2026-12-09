# Security policy

Mail Profiler handles sign-in and, with header auth on, trusts identity headers from a proxy. Please report
security problems privately rather than in a public issue.

## Reporting a vulnerability

Use GitHub's [private vulnerability reporting](https://github.com/Snoilt/mail-profiler/security/advisories/new)
("Report a vulnerability" on the Security tab). Include the version or commit, your configuration (especially
whether `ENABLE_HEADER_AUTH` is on) and steps to reproduce.

You should get a first answer within a week. Fixes are released as a new image on `ghcr.io/snoilt/mail-profiler`.

## Supported versions

Only the latest image (`latest` and the newest version tag) gets security fixes.
