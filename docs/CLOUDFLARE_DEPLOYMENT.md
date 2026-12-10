# Cloudflare deployment plan — Ofoq Connect

This repository is prepared for a separate web origin:

- Web UI: `https://ai.ofogheandishe.ir`
- API: `https://api.ofogheandishe.ir` (separate Node.js/container runtime)
- Git source: `mirahmadniyara-spec/ofog-connect`
- Production branch: `main`

## Web deployment (Cloudflare Pages)

Use a Git-connected Pages project for the static Vite frontend. Do not use Direct Upload: Git integration keeps production deployments tied to `main` and provides preview deployments.

Cloudflare build settings:

| Setting | Value |
|---|---|
| Project name | `ofoq-connect-web` |
| Git repository | `mirahmadniyara-spec/ofog-connect` |
| Production branch | `main` |
| Root directory / path | `apps/web` |
| Framework preset | `Vite` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js version | `22` |
| Build variable | `VITE_API_BASE_URL=https://api.ofogheandishe.ir/api/v1` |

The `public/_redirects` file provides the SPA fallback required for browser routes.

After the first successful preview deployment, add the custom domain in the Pages project under Custom domains: `ai.ofogheandishe.ir`. Prefer letting Cloudflare create/validate the required DNS record from the Pages custom-domain flow. Do not replace existing apex or WordPress DNS records.

## API deployment (separate service)

The current API is NestJS + Prisma + PostgreSQL. Cloudflare Pages hosts the static web build; it is not the production runtime for this existing NestJS/Express API. Deploy the API container to a Node.js/container host that supports persistent outbound connections and Prisma/PostgreSQL, then map `api.ofogheandishe.ir` to that service through Cloudflare DNS.

Required server-side settings (never put secrets in Vite variables or Git):
- `NODE_ENV=production`
- `PORT` (provided by the host)
- `DATABASE_URL` (PostgreSQL connection string; use a server-side secret)
- `JWT_ACCESS_SECRET` (random, at least 32 bytes)
- `CORS_ORIGINS=https://ai.ofogheandishe.ir`
- `FRONTEND_URL=https://ai.ofogheandishe.ir`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`
- `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_SYSTEM_PROMPT`

Run reviewed Prisma migrations during deployment. Do not use `prisma db push` for production. Keep provider keys, JWT secrets, database credentials, and SMTP credentials in the host's encrypted secrets manager.

## Release gates — do not expose as production until complete

The repository README records known limitations. In particular:
1. The current browser prototype stores access and refresh tokens in `sessionStorage`; implement a secure BFF/HttpOnly-cookie + CSRF design before real user accounts or sensitive data are used.
2. Complete the API typecheck/build, Prisma migration validation, and database-backed integration tests.
3. Configure SMTP and test email verification/password recovery.
4. Verify API CORS, TLS, rate limiting with shared storage if scaled, backups, monitoring, and restore procedure.
5. Configure and test provider secrets server-side. The AI gateway returns a configuration error until `AI_API_KEY` is set.
6. Do not enable agent actions against WordPress, Supabase, or other systems until explicit permission scopes, audit logs, and human approval for consequential actions exist.

## DNS safety

Only add the two subdomain records after their corresponding services are deployed and provide their exact target hostnames. Do not alter the root domain, WordPress records, mail records, or nameservers as part of this setup.

## Current status

This is a deployment preparation document. No Cloudflare account, DNS zone, Pages project, API host, database, billing plan, or production secret has been changed or created by this commit.
