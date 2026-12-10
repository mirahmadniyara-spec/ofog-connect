# Ofoq Connect installable web app (PWA)

The web client is configured as a Progressive Web App so users can install the same web application from supported browsers on Android, iOS, Windows, macOS, and Linux.

## Included
- Web app manifest with Persian language and RTL direction.
- Standalone display mode and theme metadata.
- App and maskable SVG icons.
- Production service-worker registration.
- App-shell caching and offline navigation fallback.
- Runtime caching for same-origin static assets only.
- API and authentication endpoints are deliberately excluded from service-worker caching.
- An install prompt where the browser supports it, plus Safari "Add to Home Screen" guidance for iOS.

## Build and serve
From `apps/web`:

```sh
npm install
npm run build
npm run preview
```

The service worker is registered only in production builds. Test installation over HTTPS (or localhost). The deployment must serve `/manifest.webmanifest`, `/sw.js`, and the icon files from the same origin as the application.

## Install notes
- Android / Chromium browsers: use the in-app Install button or the browser's Install app menu.
- iPhone / iPad: open the site in Safari, tap Share, then Add to Home Screen.
- Desktop Chromium browsers: use the install icon in the address bar or browser menu.
- Other browsers may offer a browser-specific shortcut rather than full PWA installation.

PWA installation support and prompts are controlled by each browser and operating system. The service worker provides an offline app shell; account sign-in, messaging, and API-backed functions still require network connectivity.
