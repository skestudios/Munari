# Security

## Reporting
Please report vulnerabilities privately through GitHub Security Advisories ("Report a vulnerability" on the Security tab). Do not open a public issue.

## Defences
- **Content isolation:** components render only inside `<iframe sandbox>` (no scripts, no same-origin) whose document carries a CSP of `default-src 'none'; style-src 'unsafe-inline'; img-src data:`.
- **Sanitising:** HTML is rebuilt from an allow-list of tags and attributes (`cleanHtml`); CSS is checked against an allow-list of at-rules and banned constructs (`okCss`). Both live in `public/assets/shared.js` and are tested with an XSS corpus.
- **Page security:** CSP (`script-src 'self'`, no inline scripts), `X-Frame-Options`, `nosniff`, `Referrer-Policy`.
- **Auth (old token accounts):** 128-bit random tokens, stored as SHA-256 hashes, compared in constant time.
- **Sign in with GitHub:** random single-use `state`, also bound to the browser by a cookie (blocks login CSRF); return target is an allow-list; GitHub's token is revoked immediately and never stored; session id is random, hashed at rest, rotated on every sign-in, expires after 30 days, at most 10 per person; cookie is `HttpOnly; Secure; SameSite=Lax` with the `__Host-` prefix. Any write made with the cookie must carry this site's `Origin` (and `Sec-Fetch-Site: same-origin` when sent). Sign-in, linking and sync are rate limited. New accounts need GitHub, `gh-<id>` names are reserved, and an old token account is only ever linked by proving its token (which is then disabled). Synced data is validated against an allow-list and size-capped.
- **Abuse limits:** 20 posts/hour/IP, 5 new usernames/day/IP, 200 components/user (enforced atomically in SQL), 30 KB request cap, reserved usernames.
- **`/app/`** is served as a static file (outside the Worker's page CSP) because the app is first-party code with inline script. Remote components still render only in sandboxed iframes. The desktop wrapper runs with `sandbox: true`, no Node, and opens external links in the system browser.
- **Writes** must be same-origin JSON; errors never leak internals.

- **JavaScript:** components may include a script. It runs only in `<iframe sandbox="allow-scripts">` (no same-origin, no top navigation, no popups) with a CSP of `default-src 'none'`, so it cannot make requests, read storage or cookies, or reach the page or your account. The CSP also blocks `eval`. A deny-list refuses network, storage, navigation, `eval`, hidden-feature access and escape tricks when you submit and again at export (ordinary DOM code such as `innerHTML` and classes is allowed because the sandbox, not the list, is the protection), and a reviewer reads every script before approving. A script can still use CPU (for example an endless loop) inside its own frame; reject those.
- **Source files (other languages):** React, Swift, Kotlin and the rest are stored only as text. They are never run or rendered as HTML anywhere (the pages use `textContent`/escaping, the zip just contains the text). File names are restricted to `letters, digits, . _ -` with an extension allowed for that language (so no `.exe`, `.sh` or paths), at most 6 files, and the weekly export re-checks all of it.
- **Moderation:** nothing is public until approved; the export re-validates every item and refuses unclean HTML/CSS. `/admin` needs the `ADMIN_KEY` secret ; one wrong key locks that network out for 10 minutes (also protect it with Cloudflare Access).

## Known limits
- Old token accounts cannot be recovered if the token is lost; they can be linked to GitHub while the token still works.
- Sign-in covers the website and the installed web app. The Android and desktop wrappers do not sign in yet; they send people to the website.
- IP rate limits rely on `cf-connecting-ip`; add a Cloudflare WAF rate-limiting rule on `POST /api/components` as well.
- No public reporting button yet. Items already exported must be removed from `data/` by hand (git history keeps them).
