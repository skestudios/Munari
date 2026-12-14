// Weekly export. Usage: ADMIN_KEY=... SITE=https://your.site node scripts/export.mjs [dir]
// Pulls approved components after the stored cursor, writes shards/indexes/manifest, verifies.
import { readManifest, applyBatch, verify } from './lib/export.mjs';

const dir = process.argv[2] || 'data';
const { ADMIN_KEY, FORCE } = process.env;
let SITE = (process.env.SITE || '').trim().replace(/\/+$/, '');
if (SITE && !/^https?:\/\//i.test(SITE)) SITE = 'https://' + SITE;   // tolerate "munari.example.com"
if (!SITE || !ADMIN_KEY) { console.error('Missing repo secret: add SITE (e.g. https://munari.skestudio.in) and ADMIN_KEY under Settings > Secrets and variables > Actions.'); process.exit(1); }
const why = { 403: 'ADMIN_KEY does not match the ADMIN_KEY secret in Cloudflare', 404: 'SITE is wrong or the domain is not attached to the Worker', 429: 'this network is locked out for 10 minutes after one wrong key; re-run later', 500: 'the Worker crashed; check its logs in Cloudflare', 503: 'the Worker has no ADMIN_KEY or database set' };

const m = readManifest(dir);
let cursor = { ...m.cursor }, rows = [];
for (;;) {
  let r;
  try { r = await fetch(`${SITE}/api/admin/export?after_at=${cursor.at}&after_id=${cursor.id}`, { headers: { authorization: 'Bearer ' + ADMIN_KEY.trim() } }); }
  catch (e) { console.error(`Could not reach ${SITE}: ${e.cause?.code || e.message}. Check the SITE secret and that the domain is attached.`); process.exit(1); }
  if (!r.ok) { console.error(`Export request failed: ${r.status}${why[r.status] ? ' - ' + why[r.status] : ''}`); process.exit(1); }
  const page = await r.json();
  rows.push(...page);
  if (page.length < 500) break;
  const last = page[page.length - 1];
  cursor = { at: last.reviewed_at, id: last.id };
}
const res = applyBatch(dir, rows, { force: !!FORCE });
const v = verify(dir);
console.log(`added ${res.added}, skipped ${res.skipped}, total ${v.total}, shards ${v.shards}, release ${res.manifest.version}`);
