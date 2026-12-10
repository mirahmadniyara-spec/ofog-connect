# Ofoq Connect: delivery roadmap and release gates

This roadmap is based on the current repository source, not on assumptions that planned features already exist.

## Current verified baseline

- NestJS API, Prisma/PostgreSQL schema, account registration and email verification, login/refresh/logout/password reset, profile relation, direct/group conversation persistence, and membership-checked message endpoints.
- React/Vite web client prototype.
- Docker Compose development/staging scaffolding and GitHub Actions CI.
- The latest observed CI run on 2026-12-09 completed successfully. This is not evidence of a production deployment.
- The web client currently stores bearer and refresh tokens in `sessionStorage`; do not use this as the production session design.
- The current schema has users, profiles, conversations, participants, messages and token/session records. It does not yet model a feed, posts, media, reactions, follows, communities, events, courses, calls or AI jobs.
- The WordPress bridge is a launch link only. It is not SSO and does not deploy the app.

## Release 0: stabilize the foundation (must precede public beta)

- [ ] Pin and lock dependency versions; commit lockfiles and use deterministic CI installs.
- [ ] Add unit, API integration and authorization tests for registration, verification, refresh rotation, reset, profile access, group membership and message access.
- [ ] Add health/readiness endpoints and structured, redacted logs.
- [ ] Replace browser token storage with a backend-for-frontend and Secure, HttpOnly, SameSite cookies; add CSRF protection and origin checks.
- [ ] Move rate limiting to a shared store before running multiple API replicas; configure trusted proxy behavior.
- [ ] Validate CORS allowlists and production environment variables at startup.
- [ ] Add backup/restore drills, migration rollback/recovery procedure, monitoring and alerting.
- [ ] Complete dependency, container, secret and application security scans.
- [ ] Run full build, Prisma validation/generation/migrations and database-backed tests in CI.

## Release 1: complete social foundation

- [ ] Profile editing, avatar upload through object storage, privacy controls and account deletion/export.
- [ ] Posts with text/media attachments, visibility, edit/delete and moderation states.
- [ ] Follow/friend model, block/mute/report, reactions, comments and pagination.
- [ ] Feed queries with authorization enforced in the API.
- [ ] Object storage, signed upload/download URLs, MIME/size limits and malware scanning.
- [ ] Admin moderation console, audit log and configurable quotas.

## Release 2: communities and learning

- [ ] Public/private communities, membership requests, roles, moderators and discussion threads.
- [ ] Events, RSVP, announcements and calendar integration.
- [ ] Learning modules, lessons, progress, quizzes and certificates only after content/consent rules are defined.

## Release 3: real-time communication

- [ ] WebSocket gateway, authenticated presence, delivery/read states and reconnect strategy.
- [ ] Push notifications with user-controlled preferences.
- [ ] WebRTC signaling plus SFU/TURN infrastructure, call authorization, device permissions and abuse controls.
- [ ] Group call capacity and network quality testing.

## Release 4: AI services

- [ ] AI gateway with provider abstraction, scoped permissions, quotas and cost ceilings.
- [ ] User-visible consent before audio/video recording, transcription or AI processing.
- [ ] Speech-to-text, text-to-speech and assistant features with retention/deletion controls.
- [ ] Auditability and safety/moderation policies for generated content.

## WordPress connection

- The bridge plugin in `integrations/wordpress/ofoq-connect-bridge/` provides a configurable HTTPS launch link only.
- The current WordPress.com Simple site cannot install custom plugins. Keep the existing site unchanged until a supported hosting route is explicitly approved.
- The independent app must first have a real production HTTPS URL. Do not point the WordPress bridge at localhost, a preview URL, or an unverified host.
- Domain mapping for `ofogheandishe.ir`, DNS, TLS and hosting are separate deployment tasks and require access/approval.

## Definition of done for public beta

A feature is not complete because its files exist. It must have automated tests, API authorization coverage, migration coverage, documented operations, accessible UI, error handling, privacy controls and a successful deployment to staging. Public launch additionally requires a verified backup/restore, HTTPS, monitoring, incident response and a security review.
