# Ofoq Connect multi-interface integration

- Web/PWA: `apps/web`
- WordPress: custom-plugin-compatible WordPress only; the current WordPress.com Simple plan cannot install this bridge.
- Mobile: Flutter, React Native, Kotlin, or Swift clients can use the same HTTPS REST API.
- Desktop: PWA, Electron, or Tauri can use the same API.
- TypeScript client: `packages/client-ts/src/index.ts`.

PostgreSQL is the source of truth. Every interface must call the API; no client connects directly to the database. Mobile clients should keep refresh tokens in Keychain/Keystore and access tokens in memory. The WordPress bridge is a launch link only and does not provide SSO.

Current API coverage is early: registration/login, token refresh/logout, profile, conversations, and messages. Real-time transport, presence, calling, AI, social feed, and native apps are not yet implemented.
