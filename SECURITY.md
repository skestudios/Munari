# Security

## Reporting
Please report vulnerabilities privately through GitHub Security Advisories ("Report a vulnerability" on the Security tab). Do not open a public issue.

## Defences
- **Content isolation:** components render only inside `<iframe sandbox>` (no scripts, no same-origin) whose document carries a CSP of `default-src 'none'; style-src 'unsafe-inline'; img-src data:`.
- **Sanitising:** HTML is rebuilt from an allow-list of tags and attributes (`cleanHtml`); CSS is checked against an allow-list of at-rules and banned constructs (`okCss`). Both live in `public/assets/shared.js` and are tested with an XSS corpus.
- **Page security:** CSP (`script-src 'self'`, no inline scripts), `X-Frame-Options`, `nosniff`, `Referrer-Policy`.
- **Auth:** 128-bit random tokens, stored as SHA-256 hashes, compared in constant time.
- **Abuse limits:** 20 posts/hour/IP, 5 new usernames/day/IP, 200 components/user (enforced atomically in SQL), 30 KB request cap, reserved usernames.
- **`/app/`** is served as a static file (outside the Worker's page CSP) because the app is first-party code with inline script. Remote components still render only in sandboxed iframes. The desktop wrapper runs with `sandbox: true`, no Node, and opens external links in the system browser.
- **Writes** must be same-origin JSON; errors never leak internals.

- **Moderation:** nothing is public until approved; the export re-validates every item and refuses unclean HTML/CSS. `/admin` needs the `ADMIN_KEY` secret (also protect it with Cloudflare Access).

## Known limits
- Identity is token based; losing the token loses the username. Add real login before large-scale use.
- IP rate limits rely on `cf-connecting-ip`; add a Cloudflare WAF rate-limiting rule on `POST /api/components` as well.
- No public reporting button yet. Items already exported must be removed from `data/` by hand (git history keeps them).
