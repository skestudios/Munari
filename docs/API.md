# Munari API

JSON over HTTPS. Reading approved components needs no key and has CORS enabled.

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

Every approved component is also published in [`data/`](data/) as plain JSONL (once the first weekly export has run). The weekly export writes `data/INDEX.md` (start there), per-category TSV indexes with one line per component, and `data/manifest.json`, which lists every shard with its SHA-256 checksum, so you can read, search, mirror or build on the whole collection without touching the API.

## Open data

Every approved component is also published in [`data/`](../data/) as plain JSONL once the weekly export has run. The export writes `data/INDEX.md` (start there), per-category TSV indexes with one line per component, and `data/manifest.json`, which lists every shard with its SHA-256 checksum. You can read, search or mirror the whole collection without touching the API.

Back to the [README](../README.md).
