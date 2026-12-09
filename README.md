# Ofoq Connect

A standalone, API-first communication and community platform for the Ofoq Andisheh ecosystem.

## Project direction

Ofoq Connect is designed as an independent service with multiple interfaces. WordPress is an integration surface, not the backend or system of record.

Planned architecture:
- NestJS / TypeScript API
- PostgreSQL with Prisma
- Redis infrastructure (distributed rate limiting and background work are not yet wired)
- React + Vite web client and PWA foundation
- Docker Compose deployment foundation
- WordPress bridge for linking to the independent application

## Current source package

The current development package is **v0.2 (multiface foundation)**. It contains the API, authentication and account flows, profile and conversation endpoints, web client foundation, database schema, deployment scaffolding, WordPress bridge, and Persian deployment/security notes.

## Important status

This is an early development foundation, **not a production-ready deployed service**.

Not yet implemented or verified:
- Live voice/video calling (WebRTC, SFU, TURN)
- Real-time messaging transport, presence, and push notifications
- Full social feed, events, and community workflows
- AI gateway and voice/STT/TTS features
- Native Android/iOS applications
- Production deployment, TLS, SMTP delivery, backups, and monitoring
- Full dependency installation, Prisma validation/migration, and end-to-end tests

Do not use this repository as a production service until the outstanding implementation, security review, and deployment checks are complete.

## Privacy and safety principles

- Store passwords using Argon2id and never commit credentials or environment secrets.
- Use short-lived access tokens and hashed, rotating refresh tokens.
- Require explicit consent for recording, transcription, or AI processing.
- Enforce authorization on the server, not only in the user interface.
- Apply configurable quotas and abuse controls.

## Repository status

This repository is the canonical home for the Ofoq Connect project. Keep the WordPress.com site as a public information/entry page until the independent service is actually deployed.
