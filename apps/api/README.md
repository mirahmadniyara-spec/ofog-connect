# Ofoq Connect API — backend foundation

This directory contains the first committed backend implementation, not a mock UI.

## Implemented in this commit
- NestJS HTTP API under `/api/v1`.
- PostgreSQL persistence through Prisma.
- Account registration with Argon2id password hashing.
- Email/password login with short-lived JWT access tokens.\n- Opaque 384-bit refresh tokens stored only as SHA-256 hashes, rotated on refresh, and revocable on logout. Refresh rotation uses a conditional database update to prevent concurrent reuse.
- Authenticated `GET /api/v1/auth/me` profile endpoint.
- Request DTO validation, Helmet headers, and explicit CORS allow-list.

## Not implemented yet
Email verification, password reset, social feed, real-time message transport, WebRTC/SFU/TURN, AI gateway, moderation workflows, and production deployment are not implemented by this foundation. Conversation and message persistence endpoints exist, but have not yet been integration-tested against a live database.

## Local development
1. Copy `.env.example` to `.env` and replace the JWT secret with a random secret of at least 32 bytes.
2. Start PostgreSQL and create the database named in `DATABASE_URL`.
3. Run `npm install`.
4. Run `npx prisma generate` and `npx prisma db push` for a disposable development database.
5. Run `npm run start:dev`.\n\n## Authentication endpoints\n- `POST /api/v1/auth/register` — create an account.\n- `POST /api/v1/auth/login` — return access and refresh tokens.\n- `POST /api/v1/auth/refresh` — rotate a refresh token and return a new pair.\n- `POST /api/v1/auth/logout` — revoke the submitted refresh token.\n- `GET /api/v1/auth/me` — authenticated profile.\n\nRefresh tokens are returned in the response body for API clients. A production browser integration should use a Secure, HttpOnly, SameSite cookie and CSRF protections rather than local storage.

Do not use `prisma db push` as a production migration strategy. Production requires reviewed migrations, backups, TLS, monitoring, rate limits, email verification, and a security review.
