# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Sign in with GitHub (`/auth/github`). New publishers must sign in, so usernames are verified GitHub names and cannot be squatted. Sessions use an `HttpOnly`, `Secure`, `SameSite=Lax` `__Host-` cookie; only its hash is stored. GitHub's own token is revoked right after use and never stored.
- Account sync for likes, saves and profile (`/api/sync`) with an optimistic revision lock, shown under Settings > GitHub account on the website. Also `/api/me`, sign out (this device or everywhere), account deletion, and linking an old token account (`/api/me/claim`).
- `migrations/002_github_auth.sql` and `npm run db:migrate:auth`; `schema.sql` includes the new tables.
- Tests for each sign-in rule in `test/auth.test.mjs`.

- Profile screen shows a "Sign in with GitHub" card with a short trust note to every signed-out user, in the installed app too (it opens the website to sign in), not only under Settings.

### Fixed
- The web preview (`preview/web.html`) showed a blank page because the build left out `src/util.js` and `src/auth.js`.

### Changed
- Anonymous signup is off by default. Set the Worker variable `ALLOW_ANONYMOUS=1` to restore it. Existing token accounts keep working until linked.
- The service worker no longer caches `/api/` or `/auth/`.
- The app keeps likes and saves for community components that have not loaded yet, instead of dropping them on reload.

- Add popup: tapping Add shows where you will be redirected (`/user/<handle>/add-component`) and requires a rights-and-CC0 confirmation before continuing. The website route prefills the username.
- README: logo and screenshots.
- The website's home page is now the app itself, opened on the Explorer tab, so the site and the app look and behave the same. It is generated at build time as `public/index.html`. The app also loads approved community components from the site's API, next to the weekly `data/` shards.
- The Worker's `/?cat=&q=` browse page (Explorer-style cards and sheet) stays as a fallback and for the previews.
- `ringColor()` in `public/assets/shared.js`, the same colour scale as the app's rings.
- `CODE_OF_CONDUCT.md`, repository metadata in `package.json`, and a CC0 notice for `data/`.
- `docs/ARCHITECTURE.md`: architecture, conventions and release checklist.
- Roadmap section in the README.
- `scripts/make-icons.mjs` and `npm run build`: icons and previews are generated at deploy and CI time instead of being committed.

### Changed
- The app's `SITE` now points to `https://munari.skestudio.in`.
- The website add form asks people to confirm they have all the rights to upload.
- README rewritten for users and contributors: download, self-hosting, API, roadmap and licence sections.
- `wrappers/README.md` reframed as a build guide.
- `preview/`, `public/app/index.html` and icon images are no longer committed. CI publishes the previews as an artifact.

## [1.3.0] - 2026-12-12

### Added
- Installable web app served at `/app/` (web manifest, offline cache, icons).
- GitHub Actions workflows that build the app for Android (APK), Windows, macOS and Linux (Electron), and an experimental unsigned iOS simulator build (Capacitor). Wrapper projects live in `wrappers/`.
- Admin review tabs (Pending, Approved, Rejected) and a `status` parameter on `GET /api/admin/queue`.
- `gauge()` helper in `public/assets/shared.js`, with tests.
- Issue and pull request templates, Dependabot configuration and `.editorconfig`.

### Changed
- All website pages share the app's visual design: hero card with the intensity dial, statistics row, pill tabs and larger cards.
- Preview pages show a demo banner and include sample pending items.
- Documentation reorganised; changelog moved to the repository root.

### Fixed
- Preview bundler no longer breaks the page when inlined code contains `<!--`.

## [1.2.0] - 2026-12-12

### Added
- Approval queue: submissions are stored as pending and stay private until approved in `/admin`.
- Admin API: `GET /api/admin/queue`, `POST /api/admin/review`, `GET /api/admin/export`, protected by the `ADMIN_KEY` secret.
- Weekly export workflow that publishes approved components to `data/` as sharded JSONL files with per-category indexes and a checksummed manifest.
- Abuse controls: pending-submission cap per user, duplicate detection, required CC0 licence confirmation, optional description and tags.
- The app loads published components directly from the repository's `data/` folder.
- Database migration `migrations/001_moderation.sql` for existing databases.

## [1.1.0] - 2026-12-12

### Added
- Project structure for open-source use: `src/`, `public/assets/`, `app/`, `preview/`, `test/`, CI, `LICENSE`, `SECURITY.md`, `CONTRIBUTING.md`.
- Per-IP rate limits, atomic per-user component cap, reserved usernames, same-origin and JSON checks, request size limit, bearer-token authentication with constant-time comparison, paging, `/healthz`, security headers and a strict Content Security Policy.
- Test suite and zero-install preview pages.

### Changed
- HTML sanitiser rebuilt as an allow-list; stricter CSS validation.
- Shared sanitiser code moved to `public/assets/shared.js`.

### Fixed
- `wrangler.toml` entry point and database schema.
- Database error handling no longer reports every failure as "username taken".

## [1.0.0]

- Initial release: Cloudflare Worker with D1 storage and the standalone `munari.html` app.
