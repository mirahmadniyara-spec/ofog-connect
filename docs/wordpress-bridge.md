# WordPress bridge: implementation and activation

## Current behavior

The bridge plugin adds a configurable HTTPS link from a WordPress page or post to the separately hosted Ofoq Connect web application.

1. Install and activate the ZIP on a WordPress installation that supports custom plugins.
2. Open **Settings → Ofoq Connect** and enter the public HTTPS URL of the deployed application.
3. Add the shortcode `[ofoq_connect]` to a page or post. An optional label can be supplied: `[ofoq_connect label="ورود به افق کانکت"]`.

The plugin validates that the configured address is HTTPS, restricts settings to administrators, escapes output, and does not store application credentials.

## Explicit limitations

- This is a launch-link bridge, **not single sign-on (SSO)**. WordPress and Ofoq Connect accounts remain separate.
- The plugin does not deploy, host, or configure the API.
- The application URL must be supplied only after a real HTTPS deployment exists.
- WordPress.com Simple sites do not support custom plugin installation. The current افق اندیشه site is on that plan, so this ZIP cannot be installed there without changing hosting capabilities.
- Do not upgrade a plan or purchase hosting without the site owner's explicit approval.

## Verification required before production

- Run PHP syntax checks and WordPress coding/security review.
- Build a ZIP with the single top-level directory `ofoq-connect-bridge/`.
- Test settings permissions, URL validation, shortcode rendering, logged-out behavior, and theme compatibility on a staging WordPress site.
- Deploy Ofoq Connect behind HTTPS with production secrets, SMTP, database backups, monitoring, and secure browser session handling.
- Revisit SSO only as a separate feature with a defined identity trust model, OAuth/OIDC or another reviewed protocol, CSRF/state validation, nonce/PKCE as applicable, and account-linking rules.
