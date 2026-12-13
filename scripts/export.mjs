// Weekly export. Usage: ADMIN_KEY=... SITE=https://your.site node scripts/export.mjs [dir]
// Pulls approved components after the stored cursor, writes shards/indexes/manifest, verifies.
import { readManifest, applyBatch, verify } from './lib/export.mjs';

const dir = process.argv[2] || 'data';
const { SITE, ADMIN_KEY, FORCE } = process.env;
if (!SITE || !ADMIN_KEY) { console.error('Set SITE and ADMIN_KEY'); process.exit(1); }

const m = readManifest(dir);
let cursor = { ...m.cursor }, rows = [];
for (;;) {
  const r = await fetch(`${SITE}/api/admin/export?after_at=${cursor.at}&after_id=${cursor.id}`, { headers: { authorization: 'Bearer ' + ADMIN_KEY } });
  if (!r.ok) { console.error('Export request failed:', r.status); process.exit(1); }
  const page = await r.json();
  rows.push(...page);
  if (page.length < 500) break;
  const last = page[page.length - 1];
  cursor = { at: last.reviewed_at, id: last.id };
}
const res = applyBatch(dir, rows, { force: !!FORCE });
const v = verify(dir);
console.log(`added ${res.added}, skipped ${res.skipped}, total ${v.total}, shards ${v.shards}, release ${res.manifest.version}`);
