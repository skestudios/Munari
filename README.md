<div align="center">

<img src="docs/assets/logo.svg" alt="Munari logo" width="96" height="100">

# Munari

**An open gallery of small, copy-ready UI components.**
Browse, swipe, and publish HTML/CSS snippets. Every component is CC0.

[![CI](https://github.com/skestudios/Munari/actions/workflows/ci.yml/badge.svg)](https://github.com/skestudios/Munari/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/skestudios/Munari?include_prereleases)](https://github.com/skestudios/Munari/releases)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Components: CC0](https://img.shields.io/badge/components-CC0-lightgrey.svg)](#licence)

[Website](#website) · [Download](#download) · [Self-hosting](#self-hosting) · [API](#api) · [Contributing](CONTRIBUTING.md)

</div>

<div align="center">

<img src="docs/screenshots/browse.png" alt="Munari Browse tab: swipe through components one at a time with a live preview and an intensity gauge" width="270">&nbsp;&nbsp;&nbsp;<img src="docs/screenshots/explorer.png" alt="Munari Explorer tab: search, category filters and a grid of component cards" width="270">

<sub>The Browse tab (swipe through components) and the Explorer tab (search and filter).</sub>

</div>

---

## Overview

Munari is a community library of tiny UI components: buttons, toggles, cards, loaders and more. Each one is a few lines of HTML and CSS that you can preview live and copy into your own project, with no licence strings attached.

- **Safe by design.** Submissions are sanitised against an allow-list, reviewed by a moderator, and rendered only inside sandboxed iframes.
- **Many languages.** React, Vue, Svelte, Angular, Tailwind, Web Components, Swift, Kotlin, Flutter, Android XML, Python and Unity C#. Source files are shown as text (never run) next to a live HTML/CSS preview.
- **Animations with JavaScript.** Add an optional script. It runs in a locked sandbox with no network or storage, and a person reads it before it goes public.
- **Download as a zip.** One tap saves any component as `index.html` + `style.css` (+ `script.js` when it has one), ready to open or drop into a project.
- **Free to use.** All components are released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Runs anywhere.** A website, an installable web app, and native apps for Android, Windows, macOS, Linux and iOS.
- **Open data.** Approved components are published to [`data/`](data/) as plain JSONL files with checksums, so you can read, search or mirror the whole collection.
- **Cheap to host.** One Cloudflare Worker and one D1 database.

## Website

The site's home page is the app itself, opened on the Explorer tab, so visitors get the same experience as the installed apps. Approved community components appear in it automatically. Visitors can also view author profiles and submit their own at `/add-component`. New submissions are held for review and appear only after approval.

Installable web app: open `/app/` on the deployed site and use *Install* (Chrome, Edge, Android) or *Share → Add to Home Screen* (Safari on iPhone and iPad).

## Download

**New to GitHub? Tap your device below. The file downloads straight away, with no account or sign-in needed.**

<div align="center">

[![Android](https://img.shields.io/badge/Android-Download_.apk-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Android.apk)
[![Windows](https://img.shields.io/badge/Windows-Download_.exe-0078D4?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Windows-Setup.exe)

[![macOS Apple Silicon](https://img.shields.io/badge/macOS_Apple_Silicon-Download_.dmg-000000?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-macOS-arm64.dmg)
[![macOS Intel](https://img.shields.io/badge/macOS_Intel-Download_.dmg-555555?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-macOS-x64.dmg)

[![Linux AppImage](https://img.shields.io/badge/Linux-Download_.AppImage-FCC624?style=for-the-badge&logo=linux&logoColor=black)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Linux.AppImage)
[![Linux deb](https://img.shields.io/badge/Debian%2FUbuntu-Download_.deb-A81D33?style=for-the-badge&logo=debian&logoColor=white)](https://github.com/skestudios/Munari/releases/latest/download/Munari-Linux.deb)

</div>

| Your device | Download | Then |
| --- | --- | --- |
| Android phone or tablet | [Munari-Android.apk](https://github.com/skestudios/Munari/releases/latest/download/Munari-Android.apk) | Open the file. If asked, allow installs from your browser or Files app. |
| Windows | [Munari-Windows-Setup.exe](https://github.com/skestudios/Munari/releases/latest/download/Munari-Windows-Setup.exe) (installer), or [Munari-Windows-Portable.exe](https://github.com/skestudios/Munari/releases/latest/download/Munari-Windows-Portable.exe) (no install) | Double-click it. |
| Mac with Apple chip (M1 or newer) | [Munari-macOS-arm64.dmg](https://github.com/skestudios/Munari/releases/latest/download/Munari-macOS-arm64.dmg) | Open it and drag Munari into Applications. |
| Mac with Intel chip | [Munari-macOS-x64.dmg](https://github.com/skestudios/Munari/releases/latest/download/Munari-macOS-x64.dmg) | Same as above. Not sure which Mac you have? Apple menu → About This Mac. |
| Linux | [Munari-Linux.AppImage](https://github.com/skestudios/Munari/releases/latest/download/Munari-Linux.AppImage), or [Munari-Linux.deb](https://github.com/skestudios/Munari/releases/latest/download/Munari-Linux.deb) | See the note below. |
| iPhone and iPad | Open the website in Safari | Share → Add to Home Screen. |

These links always give you the newest version. All versions are on the [Releases page](https://github.com/skestudios/Munari/releases).

Builds are not yet code-signed, so your operating system may show a warning the first time you open them:

- **Windows:** SmartScreen shows "unknown publisher". Choose *More info*, then *Run anyway*.
- **macOS:** right-click the app and choose *Open* the first time.
- **Linux:** `chmod +x Munari-Linux.AppImage && ./Munari-Linux.AppImage`, or install the `.deb`.
- **Android:** allow installs from your browser or file manager when prompted.

## Self-hosting

Requirements: Node.js 20+, a Cloudflare account.

```bash
git clone https://github.com/skestudios/Munari.git
cd Munari
npm install
npx wrangler login
npx wrangler d1 create kit-db      # paste the returned id into wrangler.toml
npm run db:init
npx wrangler secret put ADMIN_KEY  # 32+ random characters
# GitHub sign-in: create an OAuth App (callback https://YOUR-SITE/auth/github/callback), then
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npm run deploy
```

Then, in `app/munari.html`, set `REPO` (your GitHub repository URL) and `SITE` (your deployed URL) near the top of the script, and commit.

Recommended after deploying:

1. Add your domain under *Workers → munari-site → Domains & Routes*.
2. Add a Cloudflare rate-limiting rule for `POST /api/components`.
3. Protect `/admin*` with Cloudflare Access.

### Local development

```bash
npm test                          # unit and API tests
npm run build                     # generate previews and icons (git-ignored)
npm run db:init:local && npm run dev
```

`npm run build` also produces `preview/web.html` and `preview/app.html`: self-contained pages that run the real Worker code in the browser, with sample data.

### Moderation and publishing

Every submission starts as *pending*. Open `/admin`, enter your key, then approve or reject. One wrong key locks your network out of the admin for 10 minutes, so type it carefully. A weekly GitHub Actions workflow (**Weekly export**) re-validates approved components and writes them to `data/`. It needs the repository secrets `SITE` and `ADMIN_KEY`; set the repository variable `PAUSE=1` to stop it.

## API

| Endpoint | Description |
| --- | --- |
| `GET /api/components?user=&cat=&q=&limit=&before=` | Approved components as JSON, optionally filtered by category and search text. CORS enabled, max 100 per page. |
| `POST /api/components` | Submit a component for review. JSON body with `license: true`. Needs GitHub sign-in (cookie) or an old account token. |
| `GET /auth/github` | Start GitHub sign-in. |
| `GET /api/me`, `GET/PUT /api/sync` | Signed-in account and synced likes, saves and profile. |
| `DELETE /api/components/<id>` | Remove one of your components (signed in, or bearer token). |
| `GET /healthz` | Liveness check. |
| `GET /api/admin/queue?status=` | Moderation queue (bearer `ADMIN_KEY`). |
| `POST /api/admin/review` | Approve, reject or delete (bearer `ADMIN_KEY`). |
| `GET /api/admin/export` | Export feed (bearer `ADMIN_KEY`). |

The first submission under a username claims it and returns a secret token that is stored only as a SHA-256 hash. Send it as `Authorization: Bearer <token>` for later posts and deletes.

## Open data

Published components live in [`data/`](data/). Start at `data/INDEX.md`; per-category TSV indexes hold one line per component, and `data/manifest.json` lists every shard with its SHA-256 checksum.

## Project structure

```
src/            Cloudflare Worker: routes, API, pages, D1 and in-memory stores
public/assets/  Browser code and the shared sanitiser
app/            Standalone single-file app (source of truth)
wrappers/       Electron (desktop) and Capacitor (Android, iOS) wrappers
data/           Published components, generated weekly
migrations/     SQL migrations for existing databases
test/           node:test suites
docs/           Architecture and conventions
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the design and [wrappers/README.md](wrappers/README.md) for building the native apps.

## Security

Untrusted HTML and CSS never run in the page: they are allow-listed, then shown in a sandboxed iframe with a no-script, no-network policy. Please report vulnerabilities privately; see [SECURITY.md](SECURITY.md).

## Roadmap

- [ ] Tailwind CSS components
- [ ] Other frameworks and formats (React, Vue, Svelte, web components)
- [ ] Search, tags and collections
- [ ] Sign in with GitHub
- [ ] Signed desktop and mobile builds

Today every component is plain HTML and CSS. New formats will keep the same moderation and sandboxing rules.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md), then open an issue or a pull request. Notable changes are listed in the [changelog](CHANGELOG.md).

## Licence

- **Code** is released under the [MIT Licence](LICENSE).
- **Components** published through Munari, including everything in `data/`, are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Submitters confirm this when they publish.
