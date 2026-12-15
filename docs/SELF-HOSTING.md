# Self-hosting Munari

Run your own copy of the website, API and moderation queue on Cloudflare Workers and D1.

## Requirements

Node.js 20 or newer and a Cloudflare account.

## Deploy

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

Then, in `app/munari.html`, set `REPO` (your repository URL) and `SITE` (your deployed URL) near the top of the script, and commit.

## After deploying

Three things worth doing:

1. Add your domain under *Workers → munari-site → Domains & Routes*.
2. Add a Cloudflare rate-limiting rule for `POST /api/components`.
3. Protect `/admin*` with Cloudflare Access.

## Local development

```bash
npm test                          # unit and API tests
npm run build                     # generate previews and icons (git-ignored)
npm run db:init:local && npm run dev
```

`npm run build` also writes `preview/web.html` and `preview/app.html`: self-contained pages that run the real Worker code in the browser with sample data, so you can try everything without deploying.

## Moderation and publishing

Every submission starts as *pending*. Open `/admin`, enter your key, then approve or reject. One wrong key locks your network out of the admin for 10 minutes, so type it carefully. A weekly GitHub Actions workflow (**Weekly export**) re-validates approved components and writes them to `data/`. It needs the repository secrets `SITE` and `ADMIN_KEY`; set the repository variable `PAUSE=1` to stop it.

Back to the [README](../README.md).
