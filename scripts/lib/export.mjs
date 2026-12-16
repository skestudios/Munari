// Weekly data pipeline core. Pure file logic so it can be tested without a network.
// Layout written under `dir` (default ./data):
//   manifest.json            version, totals, cursor, one entry per shard (file, count, sha256)
//   shards/<Cat>/NNNN.jsonl  up to SHARD_SIZE components per file, append-only
//   index/<Cat>.tsv          one line per component: id, name, intensity, tags, description
//   INDEX.md                 entry point
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { isCatName, LIMITS, USER_RE, okCss, okJs, cleanFiles, parseFiles, cleanHtml, cleanTags } from '../../public/assets/shared.js';

export const SHARD_SIZE = 500;
export const MAX_BATCH = 5000; // a bigger weekly batch than this halts the run (override with force)

const sha = s => createHash('sha256').update(s).digest('hex');
const rd = p => readFileSync(p, 'utf8');
const tsv = s => String(s).replace(/[\t\r\n]+/g, ' ');
const slug = c => c.toLowerCase();

// Re-validate an exported row. Returns the public record, or null if it fails any check.
export function toRecord(r) {
  if (!r || !/^c[a-f0-9]{12}$/.test(r.id) || !USER_RE.test(r.username) || !isCatName(r.cat)) return null;
  if (typeof r.name !== 'string' || r.name.length < 3 || r.name.length > LIMITS.name) return null;
  if (!okCss(r.css || '')) return null;
  if (!okJs(r.js || '')) return null;
  const lang = r.lang || 'web';
  const files = cleanFiles(lang, parseFiles(r.files));
  if (files === null) return null;
  const html = cleanHtml(r.html);
  if (!html || html !== r.html) return null; // stored HTML must already be clean
  const v = Math.max(0, Math.min(100, Math.round(+r.v)));
  if (!Number.isFinite(v)) return null;
  return { id: r.id, name: r.name, cat: r.cat, v, by: r.username, desc: String(r.descr || '').slice(0, LIMITS.descr), tags: cleanTags(r.tags), html, css: r.css || '', ...(r.js ? { js: r.js } : {}), ...(lang !== 'web' ? { lang, files } : {}), at: r.created_at, license: 'CC0-1.0' };
}

const emptyManifest = () => ({ format: 1, min_app: 1, version: 0, generated: '', total: 0, cursor: { at: 0, id: '' }, shards: [] });

export function readManifest(dir) {
  const p = join(dir, 'manifest.json');
  return existsSync(p) ? JSON.parse(rd(p)) : emptyManifest();
}

// Appends `rows` (already in cursor order) and rewrites only the shards, indexes and files that changed.
export function applyBatch(dir, rows, { now = Date.now(), force = false } = {}) {
  if (rows.length > MAX_BATCH && !force) throw new Error(`Batch of ${rows.length} exceeds ${MAX_BATCH}; rerun with FORCE=1 if this is expected`);
  const m = readManifest(dir);
  const known = new Set();
  for (const s of m.shards) for (const l of rd(join(dir, s.file)).split('\n')) if (l) known.add(JSON.parse(l).id);

  let added = 0, skipped = 0;
  const touched = new Set();
  const byCat = {};
  for (const row of rows) {
    const rec = toRecord(row);
    if (!rec) { skipped++; continue; }
    if (known.has(rec.id)) continue;
    known.add(rec.id);
    (byCat[rec.cat] ||= []).push(rec);
    added++;
  }
  for (const [cat, recs] of Object.entries(byCat)) {
    for (const rec of recs) {
      const own = m.shards.filter(s => s.cat === cat);
      let sh = own[own.length - 1];
      if (!sh || sh.count >= SHARD_SIZE) {
        sh = { cat, file: `shards/${cat}/${String(own.length + 1).padStart(4, '0')}.jsonl`, count: 0, sha256: '' };
        m.shards.push(sh);
      }
      const p = join(dir, sh.file);
      mkdirSync(join(dir, 'shards', cat), { recursive: true });
      writeFileSync(p, (existsSync(p) ? rd(p) : '') + JSON.stringify(rec) + '\n');
      sh.count++;
      touched.add(sh);
    }
  }
  for (const sh of touched) sh.sha256 = sha(rd(join(dir, sh.file)));

  if (rows.length) { const last = rows[rows.length - 1]; m.cursor = { at: last.reviewed_at, id: last.id }; }
  if (added) {
    m.version++;
    m.generated = new Date(now).toISOString();
    m.total += added;
    writeIndexes(dir, m);
  }
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(m, null, 2) + '\n');
  return { added, skipped, manifest: m };
}

function writeIndexes(dir, m) {
  mkdirSync(join(dir, 'index'), { recursive: true });
  const counts = {};
  for (const cat of [...new Set(m.shards.map(s => s.cat))].sort()) {
    const lines = [];
    for (const s of m.shards.filter(x => x.cat === cat)) {
      for (const l of rd(join(dir, s.file)).split('\n')) {
        if (!l) continue;
        const r = JSON.parse(l);
        lines.push([r.id, tsv(r.name), r.v, r.tags, tsv(r.desc)].join('\t'));
      }
    }
    if (lines.length) { counts[cat] = lines.length; writeFileSync(join(dir, 'index', `${cat}.tsv`), 'id\tname\tintensity\ttags\tdescription\n' + lines.join('\n') + '\n'); }
  }
  const rows = Object.entries(counts).map(([c, n]) => `| ${c} | ${n} | \`index/${c}.tsv\` | \`shards/${c}/\` |`).join('\n');
  writeFileSync(join(dir, 'INDEX.md'), `# Munari components\n\n${m.total} components, release ${m.version}, generated ${m.generated}. All CC0-1.0.\n\n| Category | Count | Index (one line each) | Shards (JSONL, ${SHARD_SIZE} per file) |\n| --- | --- | --- | --- |\n${rows}\n\nEach shard line is a JSON object: id, name, cat, v (intensity 0-100), by, desc, tags, html, css, at, license.\nSearch with \`grep -ri "toggle" index/\`, then open the matching shard. \`manifest.json\` lists every shard with its SHA-256.\n`);
}

// Sanity checks run after a build and before anything is committed.
export function verify(dir) {
  const m = readManifest(dir);
  let total = 0;
  for (const s of m.shards) {
    const t = rd(join(dir, s.file));
    if (sha(t) !== s.sha256) throw new Error(`Hash mismatch: ${s.file}`);
    const lines = t.split('\n').filter(Boolean);
    if (lines.length !== s.count || lines.length > SHARD_SIZE) throw new Error(`Bad count: ${s.file}`);
    for (const l of lines) if (!toRecord({ ...JSON.parse(l), username: JSON.parse(l).by, descr: JSON.parse(l).desc, created_at: JSON.parse(l).at })) throw new Error(`Invalid record in ${s.file}`);
    total += lines.length;
  }
  if (total !== m.total) throw new Error('Manifest total does not match shards');
  return { total, shards: m.shards.length };
}
