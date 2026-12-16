# Ofoq Connect

A standalone, API-first communication and community platform for the Ofoq Andisheh ecosystem.

## Architecture and interfaces

- **Independent API:** NestJS / TypeScript with PostgreSQL and Prisma.
- **Web/PWA:** React + Vite. The prototype now includes registration/login, account workspace, conversation list, direct-conversation creation, and basic message send/read through the API.
- **TypeScript client:** `packages/client-ts/src/index.ts`, a platform-neutral REST client for browser, PWA, and JavaScript-based mobile clients.
- **API contract:** `docs/api/openapi.yaml`.
- **WordPress bridge:** `integrations/wordpress/ofoq-connect-bridge`, a secure HTTPS launch link for WordPress installations that support custom plugins. It does not provide SSO.
- **Mobile/desktop:** Flutter, React Native, Kotlin, Swift, PWA, Electron, or Tauri can connect through the same HTTPS API. Mobile clients should keep refresh tokens in Keychain/Keystore.

PostgreSQL is the source of truth. No client interface should connect directly to the database.

## Current development package

The local v0.2 development bundle includes:
- Account registration, email verification, login, refresh rotation, logout, and password reset endpoints.
- Argon2id password hashing and hashed one-time/refresh tokens.
- Profile and conversation/message REST endpoints with server-side membership checks.
- React web client foundation and initial messaging workspace.
- PostgreSQL/Prisma schema and initial migration.
- Dockerfiles, Compose scaffolding, CI workflow, and WordPress bridge.
- Initial TypeScript client and OpenAPI contract.

## Repository synchronization status

The GitHub repository now contains an initial NestJS/Prisma API implementation under `apps/api`, including registration, Argon2id password hashing, JWT login, authenticated profile lookup, persisted direct/group conversations, and membership-checked message read/write endpoints. This is a real backend source foundation, but it is not yet a complete social/communications product or a deployed service.

## Admin console

The admin console is protected by server-side authorization. Set `ADMIN_EMAILS` on the API host to a comma-separated allowlist of existing, verified account email addresses. Only those accounts receive the Management tab and can call `/api/v1/admin/*`. The initial panel provides service counts, searchable user listing, and account suspension/reactivation. An unset allowlist disables admin access. Never put this setting in the web app environment or commit real administrator addresses/secrets. Sign out and sign in again after changing the allowlist.

## Run locally with Docker Compose

1. Copy `.env.example` to `.env`.
2. Replace `POSTGRES_PASSWORD` and `JWT_ACCESS_SECRET` with strong random values. Configure SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`) and set `FRONTEND_URL` / `CORS_ORIGINS` to the actual web origin.
3. Run `docker compose up --build -d` from the repository root. The API container applies committed Prisma migrations before starting.
4. Open `http://localhost:8080`. The API listens on `http://localhost:3000` (both ports are bound to loopback by default; put a TLS reverse proxy in front before exposing publicly).
5. Back up the PostgreSQL volume and protect `.env`. Do not use the example secrets in production.

The Compose stack is a self-hosted development/staging baseline. It does not include Redis, WebRTC/SFU/TURN, object storage, or a production reverse proxy.

## Verification status

Static syntax checks were completed locally for 26 TypeScript/TSX source files with no syntax diagnostics; PHP syntax check for the WordPress bridge passed; JSON configuration files parsed successfully; ZIP archive integrity was checked.

A full dependency installation attempt timed out in this environment. Therefore, a complete TypeScript typecheck/build, Jest run, Prisma validation/generation/migration, and database-backed integration test have **not** been confirmed. Docker/PostgreSQL runtime was unavailable in the local environment.

## Not yet implemented or production-verified

- Real-time messaging transport (WebSocket), presence, and push notifications.
- Voice/video calls (WebRTC, SFU, TURN).
- Full social feed, groups/events workflows, and learning modules.
- AI gateway, voice, speech-to-text, and text-to-speech.
- Native Android/iOS applications and multi-platform end-to-end tests.
- Browser production token handling using a secure BFF/HttpOnly-cookie design. The current web prototype stores session tokens in sessionStorage and must not be treated as production-ready.
- Production deployment, domain/TLS, SMTP, backups, monitoring, rate-limit storage shared across replicas, and security review.
- WordPress SSO. The current bridge package is a launch link only and must not be presented as full integration.

## Security requirements before public launch

- Never commit `.env`, production secrets, database dumps, private keys, or personal data.
- Configure a strong random `JWT_ACCESS_SECRET`, HTTPS, SMTP, backups, and monitoring.
- Verify consent and retention policies before recording, transcription, or AI processing.
- Enforce authorization in the API, not only in the user interface.
- Apply configurable quotas, abuse controls, and a shared rate-limit backend for multi-instance deployment.

**This repository is an early development baseline, not a production-ready deployed service.**

The current WordPress.com Simple plan cannot install custom plugins or host the independent backend. Keep the existing WordPress.com page as the public information/entry page until the independent service is deployed.

## Central AI gateway (initial implementation)

The API includes an authenticated, provider-neutral chat gateway:
- `POST /api/v1/ai/chat` (JWT required).
- Request body: `{ "messages": [{ "role": "user", "content": "..." }] }`.
- The AI provider endpoint, API key, model, and system prompt are configured only in the API server environment (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_SYSTEM_PROMPT`).
- The API key is never sent to browser or mobile clients.
- Requests are bounded by DTO validation, a per-route throttle, and a 45-second upstream timeout.
- The gateway uses the OpenAI-compatible Chat Completions interface, allowing compatible providers to be swapped without changing clients.

This is the first text-chat gateway only. It does not yet include conversation persistence, retrieval/memory, speech, moderation workflows, or production provider credentials. Configure secrets on the server before testing; never commit them.
