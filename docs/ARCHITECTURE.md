# Architecture and conventions

This document describes how Munari is built and the rules every change must respect. It complements [CONTRIBUTING.md](../CONTRIBUTING.md) and [SECURITY.md](../SECURITY.md).

## Overview

Munari is a community gallery of small UI components, published under CC0.

| Part | Path | Technology |
| --- | --- | --- |
| Website and API | `src/`, `public/` | Cloudflare Worker, D1 (SQLite) |
| Standalone app | `app/munari.html` | One dependency-free HTML file |
| Installable app and native builds | `public/app/`, `wrappers/` | PWA, Capacitor (Android, iOS), Electron (Windows, macOS, Linux) |
| Published content | `data/` | JSONL shards, generated weekly |
| Home page | `public/index.html` | Generated copy of `app/munari.html` that starts on Explorer; served as a static asset at `/` |
| Previews | `preview/` | Generated (not committed), runs the real Worker code in the browser |

## Request flow

1. A visitor submits a component through `/add-component` (`POST /api/components`).
2. The Worker validates and sanitises it, applies rate limits and caps, and stores it as `pending`.
3. An administrator reviews it at `/admin` and approves or rejects it.
4. Only `approved` components appear on the site, in the public API and in the export.
5. The weekly export workflow re-validates approved components and writes them to `data/`, which the standalone app reads from GitHub.

## Code organisation

- `src/app.js` contains routing and the API. It depends only on the store interface.
- `src/d1store.js` (production) and `src/memstore.js` (tests and previews) implement the same interface. Change both together; `store.addComponent` returns `'ok' | 'cap' | 'pending'`.
- `src/pages.js` renders server-side pages. Styling for every page lives there.
- `public/assets/shared.js` is the single source for sanitising (`cleanHtml`, `okCss`), limits and shared helpers such as `gauge()`. The server, the browser and the tests all import it. Do not duplicate it.
- `public/assets/*.js` is browser code for individual pages. `browse.js` handles the Explorer: instant filter, Enter-to-search, and the component sheet (dial, View code, Copy code); navigation goes through `window.__go` so the previews keep working.
- `store.list` accepts `cat` (exact category) and `q` (text matched against name, tags and description, wildcards escaped). Keep both stores identical.
- `scripts/export.mjs` and `scripts/lib/export.mjs` generate `data/`. Never edit `data/` by hand.
- `scripts/build-preview.mjs` bundles the Worker and pages into `preview/web.html` and copies the app to `preview/app.html` and `public/app/index.html`.
- `scripts/make-icons.mjs` draws the app icons as PNG files with no dependencies.
- Both run automatically before `wrangler deploy` (the `[build]` section of `wrangler.toml`), so generated files are never committed.

## Rules

### Bundling for previews
Everything bundled into `preview/web.html` must stay dependency-free, use single-line `import` statements, and avoid top-level name clashes between files.

### Moderation
New components are `pending`. Public reads, the API and the export use `approved` only.

### Untrusted content
- Component HTML and CSS are allow-listed and rendered only inside `<iframe sandbox>` with the Content Security Policy produced by `doc()`.
- Content loaded from `data/` in the standalone app is rendered the same way.

### Worker pages
- No inline scripts. The page CSP is `script-src 'self'`; client code belongs in `public/assets/`.
- Do not load third-party fonts, scripts or styles.

### Authentication
Tokens are stored only as hashes, compared in constant time, never logged and never placed in URLs.

GitHub sign-in lives in `src/auth.js` (routes `/auth/*`, `/api/me`, `/api/me/claim`, `/api/sync`). Store methods are in both `d1store.js` and `memstore.js`. Tests fake GitHub through `env.ghFetch`. Rules to keep: state is single use and cookie-bound; every cookie-authenticated write goes through `sameSite()`; never store or log GitHub's token; sync data goes through `cleanSync()`.

### Abuse controls
Keep rate limits, size caps, same-origin checks and generic 500 responses.

## Release checklist

1. Add an entry to [CHANGELOG.md](../CHANGELOG.md) and bump `version` in `package.json` (and `VER` in `app/munari.html`) for user-visible changes.
2. `npm test`. Add tests for every bug fixed and every security rule added.
3. `npm run build` to confirm the previews and icons still generate.
4. Update the README and `SECURITY.md` when behaviour changes.
5. On GitHub: Releases → Draft a new release → pick a new tag (e.g. `v1.3.1`) → Publish. The **Release apps** workflow then attaches the Android, Windows, macOS and Linux files, which the README download buttons point at.

## Style

Small functions; comments explain why, not what; no new dependencies without a clear reason.
