# Munari

A community gallery of tiny UI components. Two parts, one repo:

| Part | Path | What it is |
| --- | --- | --- |
| **Web app** | `src/`, `public/` | Cloudflare Worker + D1. Browse, publish and share components. |
| **Mobile-style app** | `app/munari.html` | Single-file app. Served at `/app/` as an installable web app; built into Android, Windows, Mac, Linux and iOS apps by GitHub Actions (see [wrappers/README.md](wrappers/README.md)). |

Try both without installing anything: run `npm run build`, then open `preview/app.html` and `preview/web.html` in a browser. The CI run also publishes them as a downloadable artifact.

## Routes

| URL | What it does |
| --- | --- |
| `/` | Browse the latest components (paged with `?before=`) |
| `/add-component` | Publish a component |
| `/profile/user/<username>` | Public profile and that user's components |
| `GET /api/components?user=&limit=&before=` | JSON feed of **approved** components, CORS enabled, max 100 |
| `/admin` | Review queue (needs `ADMIN_KEY`) |
| `GET /api/admin/queue`, `POST /api/admin/review`, `GET /api/admin/export` | Admin API (bearer `ADMIN_KEY`) |
| `POST /api/components` | Submit for review (JSON body incl. `license: true`, `Authorization: Bearer <token>` after the first post) |
| `DELETE /api/components/<id>` | Remove one of your components (bearer token) |
| `GET /healthz` | Liveness check |

## Quick start

```bash
npm install
npm test                 # sanitiser + API tests
npm run build            # generate preview/ and the app icons
npm run db:init:local && npm run dev
```

## Deploy

1. `npx wrangler login`
2. `npx wrangler d1 create kit-db`, paste the id into `wrangler.toml`
3. `npm run db:init` (new database) or `npm run db:migrate` (existing one)
4. `npx wrangler secret put ADMIN_KEY` (use 32+ random characters)
5. `npm run deploy`
6. Dashboard → Workers → munari-site → Domains & Routes → add your domain
7. In `app/munari.html` set `REPO` and `SITE` (see the configuration comment near the top of the script), then commit

## Moderation and weekly content

Submissions start as *pending*. Open `/admin`, paste your key, then approve or reject. Every Sunday the **Weekly export** workflow (needs repo secrets `SITE`, `ADMIN_KEY`) writes newly approved components into `data/` and tags the release. Set repo variable `PAUSE=1` to stop it. The app reads that data straight from GitHub; `data/INDEX.md` describes the layout. All components are CC0.

## How usernames work

The first post under a username claims it and returns a secret token, kept in that browser's localStorage and shown once on screen. Later posts and deletes send it as a bearer token. It can be pasted into the form to post from another device. Tokens are stored only as SHA-256 hashes. A real login (e.g. GitHub OAuth) is the natural next step.

## Security model

See [SECURITY.md](SECURITY.md). In short: allow-list HTML and CSS sanitising, sandboxed iframes with a no-script/no-network CSP, strict page CSP, per-IP rate limits, atomic per-user caps, same-origin write checks.

## Project layout

```
src/            Worker: app.js (routes + API), pages.js, d1store.js, memstore.js
public/assets/  Browser code + shared.js (sanitiser, used by server, browser, tests)
app/            Standalone mobile-style app (source of truth)
wrappers/       Electron (desktop) and Capacitor (Android/iOS) wrappers, built by workflows in .github/workflows/
preview/        Generated zero-install previews (git-ignored, built by `npm run build`)
test/           node:test suites
docs/           Architecture and conventions
data/           Published components (generated weekly by CI)
migrations/     SQL migrations for existing databases
```

## Roadmap

- Components written with Tailwind CSS.
- Components for other frameworks and languages (for example React, Vue, Svelte and web components).
- Search, tags and collections.
- Sign-in with GitHub.

Today every component is plain HTML and CSS, rendered in a sandbox. Support for more formats is planned and will keep the same moderation and sandboxing rules.

## Known limitations

- Identity is token based. A full login system is the natural next step.
- Components removed after they were exported stay in `data/` until pruned by hand.
- Desktop and Android builds are unsigned; iOS distribution requires an Apple Developer account. See [wrappers/README.md](wrappers/README.md).

## Contributing & licence

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [changelog](CHANGELOG.md). Released under the [MIT licence](LICENSE).
