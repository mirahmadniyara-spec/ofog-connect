# Supabase deployment for Ofoq Connect

Ofoq Connect remains the single API and identity layer. WordPress is a presentation/entry layer; it should not store chat history, profiles, media binaries, or community activity in its own database.

## Implemented integration

- Prisma continues to use PostgreSQL through DATABASE_URL. For hosted deployment, use the server-side Supabase Postgres connection string shown in Supabase Connect; prefer the Session Pooler where appropriate.
- Media files are uploaded to a private Supabase Storage bucket. Only file metadata is stored in PostgreSQL.
- Upload and signed-link routes require the existing Ofoq JWT. The Supabase service-role key is read only by the API process.
- Signed links are temporary. Public podcast distribution should use a separate publish workflow and a public distribution provider, not expose every member upload.

## Required runtime configuration

Set DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_ACCESS_SECRET, SMTP credentials, and the actual API/frontend origins as server-side environment variables. Never place the service-role key in browser code, PWA code, WordPress settings, or a public repository.

Create a private Storage bucket named ofoq-media-private with a 50 MiB file limit. Allowed MIME types: JPEG, PNG, WebP, GIF, MPEG/MP4/AAC/WAV/OGG audio, MP4/WebM video, and PDF.

Run the Prisma migration in apps/api/prisma/migrations after DATABASE_URL points at the Supabase database. Deploy the API behind HTTPS with backups, monitoring, and a production rate-limit backend.

## API

- POST /api/v1/media/upload — authenticated multipart upload; field name file; maximum 50 MiB.
- GET /api/v1/media/:id/url — authenticated, owner-only temporary signed URL.

## WordPress status

The connected WordPress.com Simple site cannot install custom plugins or host this API. The separate ofogheandishe.ir installation is not available through the connected WordPress account, so no live-site change is made. The repository README refers to a WordPress bridge directory, but its source files are not present in the tracked tree. Do not install a guessed or duplicate plugin; recover the earlier bridge source before extending it.

Internet Archive credentials previously exposed in chat must be rotated before any archive upload integration is enabled.
