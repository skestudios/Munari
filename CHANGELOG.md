# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Many more built-in component categories.
- Suggest a new category when publishing. An admin approves or rejects it; rejected ones move the component to Other. Existing databases: run `migrations/005_categories.sql`.

## [1.3.1] - 2026-12-15

### Fixed
- Component scripts never ran on the website (Add preview, admin review, Browse, profiles): the page's security policy only allows scripts from our own files, and a preview frame inherits it. The policy now carries a fresh random nonce per response, and only a component script that passed the safety check gets it. Pages themselves still refuse inline scripts.
- Publishing now shows a clear "Submitted for review" message with a link to your submissions, instead of jumping to your profile.
- Your profile has a "Your submissions" list with every component and its status (awaiting review, approved, rejected with the reason). It works when you are signed in with GitHub, not only with an old token.
- Admin review: the "Run script" button sits above the script, is full width and says what to do.
- Sandbox: a component whose `body` is a grid and whose wrapper uses `width:100%` no longer collapses to nothing (the preview page now gives the body a full-width grid column).
- Sandbox: scripts may call `navigator.vibrate(...)` (a haptic tap). Every other use of `navigator` is still refused.

### Changed
- New description everywhere (`package.json`, the web app manifest, the desktop wrapper and the page meta tags): "Skip the endless scrolling. Swipe through small UI components, try them live, and copy the code for HTML, React, Vue, Swift and more. Free and open."

### Added
- README rewritten shorter and cleaner; the self-hosting and API details moved to `docs/SELF-HOSTING.md` and `docs/API.md`. One description used everywhere (GitHub About, `package.json`, the website).
- Discoverability. A new README (what it is, features, install, how it works, self-hosting, API, FAQ) with fresh screenshots, including the component page; one clean page description plus canonical, Open Graph, Twitter and JSON-LD tags on the home page; `public/robots.txt`, `public/sitemap.xml`; `llms.txt` (repository root and `/llms.txt`) describing the project for AI search; a 1280x640 social preview image (`docs/assets/social-preview.png`); richer `package.json` keywords.
- The code on the component page now has tabs: HTML, CSS and JS for web components (only the ones that have code), one tab per source file for other languages (such as `Counter.swift` and `Theme.swift`), and a Preview tab with the HTML/CSS/JS that powers the live preview. Copy copies the tab you are looking at.
- Component page. Tapping Open in the Explorer (or a result in search, or a row in Saved or Profile) opens a separate page instead of jumping to the Browse tab. It shows the live, interactive component, the Like, Download, Report and Save row, the component's code with a Copy button, and a Similar components list shown as Explorer-style cards with live previews (same category and language first, closest intensity next; a preview runs only while its card is on screen). Tapping a similar component opens its page; the back arrow or the phone's back button returns step by step, and the Explorer list is still where you left it. Previews behind the page are stopped.
- Windowed lists, the way Pinterest does it. The Explorer keeps the full list height but only the cards on screen plus a small buffer exist in the page; cards that scroll far away are removed and new ones are created as you scroll. Browse does the same with its slides. With 1,500 components the page holds about 5 cards, 7 slides and at most 3 running previews. A live preview starts only for cards on screen and only after scrolling pauses, one or a few per frame (fewer on weak devices), so a low-spec phone never starts many at once. The buffer, the number of previews and the pause are set by the Low, Medium or High performance mode.
- Community components are fetched in chunks: only the newest shard at start, the next one when you get near the end of Browse or the Explorer list, and all of them when you open search.
- Previews no longer keep running behind the tab you are not on.
- Device-aware performance. The app reads RAM, CPU cores, data saver and reduced-motion, then times a few real frames, and picks Low, Medium or High (Settings > Appearance can override it). Low mode turns off blur, shadows and animations and keeps only the component you are looking at running. Previews are mounted only near the screen and dropped when far, in both Browse and Explorer.
- Explorer redesign: no counter, title or search bar. A search icon in the corner opens a full-screen search. Cards are large, one per row, and interactive without opening; the intensity meter and the category/intensity line are gone.
- The counter pill is hidden on Browse and Explorer.
- Canvas and SVG animation (`<canvas>`, `<animate>`, `<animateTransform>`, `<animateMotion>`, `<set>`, `<text>`, `<pattern>`) are now kept, so those animations run in the sandbox. SVG animation may only target harmless presentation attributes (never `href` or an event handler).
- When a script is refused, the Add page and the API now say why.
- `test/app.test.mjs`.
- Languages. A component can now be React, Vue, Svelte, Angular, Tailwind, Web Component, Swift/SwiftUI, Kotlin/Compose, Flutter/Dart, Android XML, Python, Unity/C# or Other, with up to 6 source files (the right file type for the language, 8,000 characters each, 24,000 in total). The source is stored and shown as text and is never run; the HTML/CSS (and optional JS) stays as the safe live preview.
- The Add form has a language picker and a file editor. The Explorer shows the language on each card, finds components by language in search, and has language chips when more than one language is present. The admin page shows the source as plain text.
- The zip download of a non-web component holds `source/` (your files), `preview/` (the plain HTML/CSS/JS) and a `README.txt`.
- `migrations/004_languages.sql` and `npm run db:migrate:lang` (adds `components.lang` and `components.files`).
- `test/languages.test.mjs`.
- On the Add page, choosing a language now shows "Your <language> code" first, then a clearly labelled "Live preview" section for the HTML, CSS and JavaScript.
- JavaScript on components (for animation). It runs only in a locked sandbox: `<iframe sandbox="allow-scripts">` without same-origin, under a CSP with no network, so a script cannot read the page, storage, cookies or accounts, or send anything out. A deny-list (`okJs`) also refuses network, storage, navigation, `eval` and obfuscation before a script is stored, and the weekly export re-checks it.
- The admin page marks components that contain JavaScript, shows the script, and only runs it when the reviewer taps "Run script in the sandbox".
- The Add form (website and app) has a JavaScript box. The zip download adds `script.js` and links it from `index.html`.
- `migrations/003_javascript.sql` and `npm run db:migrate:js` (adds `components.js`, default empty).
- `test/js.test.mjs`: the deny-list, the CSP, the API, the export and parity between the app's and the server's rules.
- Sign in with GitHub (`/auth/github`). New publishers must sign in, so usernames are verified GitHub names and cannot be squatted. Sessions use an `HttpOnly`, `Secure`, `SameSite=Lax` `__Host-` cookie; only its hash is stored. GitHub's own token is revoked right after use and never stored.
- Account sync for likes, saves and profile (`/api/sync`) with an optimistic revision lock, shown under Settings > GitHub account on the website. Also `/api/me`, sign out (this device or everywhere), account deletion, and linking an old token account (`/api/me/claim`).
- `migrations/002_github_auth.sql` and `npm run db:migrate:auth`; `schema.sql` includes the new tables.
- Tests for each sign-in rule in `test/auth.test.mjs`.
- Download button under every component (it replaces View code). It saves a `.zip` with `index.html` and `style.css`, built in the app with no library. Browsers and the desktop app save the file; the Android and iOS apps write it to the cache and open the share sheet (Save to Files, Drive and so on), using the new `@capacitor/filesystem` and `@capacitor/share` plugins. If a device cannot download, the old code sheet with Copy code opens instead.
- `test/download.test.mjs` reads the zip back and checks every file and checksum, including every built-in component.
- Release workflow (`.github/workflows/release.yml`): publishing a GitHub release builds the Android, Windows, macOS (Apple Silicon and Intel) and Linux apps and attaches them under fixed names. The README download buttons use `releases/latest/download/...`, so they always fetch the newest version.
- Admin lockout: one wrong key locks that network out of the admin API for 10 minutes, even if the right key follows. Requests with no key are not counted. Reuses the `rate_limits` table, so no migration.
- README shows two screenshots (Browse and Explorer) and a step-by-step download table for people new to GitHub.
- Profile screen shows a "Sign in with GitHub" card with a short trust note to every signed-out user, in the installed app too (it opens the website to sign in), not only under Settings.

### Fixed
- Copy code only selected the text in some viewers, because they block the browser clipboard. It now falls back to the older copy method, and only selects the text if both fail.
- Open in the Explorer no longer switches to Browse and scrolls to that component.
- Tapping a component in Explorer sent the list back to the top. Any tap that no other handler took was read as a tab tap, because the page body also carries the current tab name. Only the real tab buttons switch tabs now.
- The bottom bar lost its raised Add button and active-tab look on weak devices (Low mode). It looks the same in every performance mode again.
- Animations that worked elsewhere did nothing here: `<canvas>` and SVG `<animate>` were stripped, and the script check refused ordinary code (classes with `constructor`, `innerHTML`, `this[...]`, `</div>` in strings). The check now only refuses network, storage, navigation, `eval` and escape tricks, and a refused script is explained instead of silently dropped.
- Typing in a component on the Browse tab moved the screen to the next component. The keyboard resizes the screen and the resize handler passed the event as the offset, so the feed was not re-placed. It now re-places the feed and never lets focusing a field scroll it.
- The browser previews (`preview/web.html`) cut their own scripts short, so the language picker and other page scripts did nothing there. `test/preview.test.mjs` now guards this.
- The weekly export now explains failures (wrong key, wrong SITE, locked out) and accepts a SITE without `https://` or with a trailing slash.
- The Frosted sign-in and Hard-shadow buttons snippets were missing their HTML; they now include it.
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
- The weekly export now explains failures (wrong key, wrong SITE, locked out) and accepts a SITE without `https://` or with a trailing slash.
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
- The weekly export now explains failures (wrong key, wrong SITE, locked out) and accepts a SITE without `https://` or with a trailing slash.
- `wrangler.toml` entry point and database schema.
- Database error handling no longer reports every failure as "username taken".

## [1.0.0]

- Initial release: Cloudflare Worker with D1 storage and the standalone `munari.html` app.
