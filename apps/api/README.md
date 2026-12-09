# Ofoq Connect API — backend foundation

This directory contains the first committed backend implementation, not a mock UI.

## Implemented in this commit
- NestJS HTTP API under `/api/v1`.
- PostgreSQL persistence through Prisma.
- Account registration with Argon2id password hashing.
- Email/password login with short-lived JWT access tokens.
- Authenticated `GET /api/v1/auth/me` profile endpoint.
- Request DTO validation, Helmet headers, and explicit CORS allow-list.

## Not implemented yet
Email verification, refresh-token sessions, password reset, social feed, groups, messaging transport, WebRTC/SFU/TURN, AI gateway, moderation workflows, and production deployment are not implemented by this foundation.

## Local development
1. Copy `.env.example` to `.env` and replace the JWT secret with a random secret of at least 32 bytes.
2. Start PostgreSQL and create the database named in `DATABASE_URL`.
3. Run `npm install`.
4. Run `npx prisma generate` and `npx prisma db push` for a disposable development database.
5. Run `npm run start:dev`.

Do not use `prisma db push` as a production migration strategy. Production requires reviewed migrations, backups, TLS, monitoring, rate limits, email verification, and a security review.
