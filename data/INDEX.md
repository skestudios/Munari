# Munari components

5 components, release 1, generated 2026-12-16T15:21:52.434Z. All CC0-1.0.

| Category | Count | Index (one line each) | Shards (JSONL, 500 per file) |
| --- | --- | --- | --- |
| Buttons | 2 | `index/Buttons.tsv` | `shards/Buttons/` |
| Dials | 1 | `index/Dials.tsv` | `shards/Dials/` |
| Tabs | 1 | `index/Tabs.tsv` | `shards/Tabs/` |
| Toggles | 1 | `index/Toggles.tsv` | `shards/Toggles/` |

Each shard line is a JSON object: id, name, cat, v (intensity 0-100), by, desc, tags, html, css, at, license.
Search with `grep -ri "toggle" index/`, then open the matching shard. `manifest.json` lists every shard with its SHA-256.
