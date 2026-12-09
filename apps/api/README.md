# Ofoq Connect API — backend foundation

This directory contains the first committed backend implementation, not a mock UI.

## Implemented in this commit
- NestJS HTTP API under `/api/v1`.
- PostgreSQL persistence through Prisma.
- Account registration with Argon2id password hashing.
- Email/password login with short-lived JWT access tokens.
- Opaque 384-bit refresh tokens stored only as SHA-256 hashes, rotated on refresh, and revocable on logout. Refresh rotation uses a conditional database update to prevent concurrent reuse.
- Authenticated `GET /api/v1/auth/me` profile endpoint.
- Request DTO validation, Helmet headers, and explicit CORS allow-list.
- Global in-memory API throttling (100 requests/minute per client IP) and stricter limits on sensitive authentication endpoints.
- Email verification and password-reset flows with random one-time tokens stored as SHA-256 hashes, expiration, and SMTP delivery.
- Password reset revokes all active refresh sessions; login and refresh require a verified email.

## Not implemented yet
The backend email endpoints are implemented, but the frontend verification/reset pages and production SMTP configuration are not yet provisioned. Social feed, real-time message transport, WebRTC/SFU/TURN, AI gateway, moderation workflows, and production deployment remain unimplemented. Conversation and message persistence endpoints exist, but have not yet been integration-tested against a live database.

## Local development
1. Copy `.env.example` to `.env` and replace the JWT secret with a random secret of at least 32 bytes.
2. Start PostgreSQL and create the database named in `DATABASE_URL`.
3. Run `npm install`.
4. Run `npx prisma generate` and `npx prisma db push` for a disposable development database.
5. Set `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` to a real mail provider before testing registration or password recovery.
6. Run `npm run start:dev`.

## Authentication endpoints
- `POST /api/v1/auth/register` — create an account.
- `POST /api/v1/auth/login` — return access and refresh tokens.
- `POST /api/v1/auth/verify-email` — consume a one-time email verification token.
- `POST /api/v1/auth/resend-verification` — request another verification email.
- `POST /api/v1/auth/forgot-password` — request a password reset email.
- `POST /api/v1/auth/reset-password` — consume a one-time reset token and change the password.
- `POST /api/v1/auth/refresh` — rotate a refresh token and return a new pair.
- `POST /api/v1/auth/logout` — revoke the submitted refresh token.
- `GET /api/v1/auth/me` — authenticated profile.

Refresh tokens are returned in the response body for API clients. A production browser integration should use a Secure, HttpOnly, SameSite cookie and CSRF protections rather than local storage.

Do not use `prisma db push` as a production migration strategy. Production requires reviewed migrations, backups, TLS, monitoring, distributed rate-limit storage (for multi-instance deployments), correct reverse-proxy IP configuration, email verification, and a security review. The current in-memory throttler is suitable as a baseline for a single instance, not as a shared production limiter across multiple replicas.
