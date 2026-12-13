import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyBatch, verify, toRecord, readManifest, SHARD_SIZE, MAX_BATCH } from '../scripts/lib/export.mjs';

const row = (i, o = {}) => ({ id: 'c' + i.toString(16).padStart(12, '0'), username: 'alice', name: 'Toggle ' + i, cat: 'Controls', v: 40, html: '<b>' + i + '</b>', css: '', created_at: i, reviewed_at: i, descr: 'A\ttoggle', tags: 'switch', ...o });
const tmp = () => mkdtempSync(join(tmpdir(), 'munari-'));

test('builds shards, indexes, manifest and verifies', () => {
  const d = tmp();
  const r = applyBatch(d, [row(1), row(2)], { now: 0 });
  assert.equal(r.added, 2);
  assert.equal(verify(d).total, 2);
  assert.match(readFileSync(join(d, 'index/Controls.tsv'), 'utf8'), /Toggle 1\t40\tswitch\tA toggle/);
  assert.match(readFileSync(join(d, 'INDEX.md'), 'utf8'), /2 components/);
  assert.deepEqual(readManifest(d).cursor, { at: 2, id: row(2).id });
});

test('append-only: second run adds, never rewrites old shards or duplicates', () => {
  const d = tmp();
  applyBatch(d, [row(1)], { now: 0 });
  const r2 = applyBatch(d, [row(1), row(2)], { now: 0 });
  assert.equal(r2.added, 1);
  assert.equal(readManifest(d).version, 2);
  assert.equal(verify(d).total, 2);
});

test('rolls over to a new shard at the size limit', () => {
  const d = tmp();
  applyBatch(d, Array.from({ length: SHARD_SIZE + 1 }, (_, i) => row(i + 1)), { now: 0 });
  const m = readManifest(d);
  assert.equal(m.shards.length, 2);
  assert.equal(m.shards[0].count, SHARD_SIZE);
});

test('invalid or unsafe rows are skipped', () => {
  const d = tmp();
  const bad = [row(1, { html: '<script>x</script>' }), row(2, { css: '@import "x";' }), row(3, { cat: 'Nope' }), row(4, { html: '<b onclick=x>hi</b>' }), row(5, { username: 'A' })];
  const r = applyBatch(d, [...bad, row(6)], { now: 0 });
  assert.equal(r.added, 1);
  assert.equal(r.skipped, 5);
  assert.equal(toRecord(row(7)).license, 'CC0-1.0');
});

test('oversized batch halts unless forced; tampered shard fails verify', () => {
  const d = tmp();
  assert.throws(() => applyBatch(d, Array.from({ length: MAX_BATCH + 1 }, (_, i) => row(i + 1)), { now: 0 }), /exceeds/);
  applyBatch(d, [row(1)], { now: 0 });
  const m = readManifest(d);
  writeFileSync(join(d, m.shards[0].file), readFileSync(join(d, m.shards[0].file), 'utf8') + '\n{"x":1}\n');
  assert.throws(() => verify(d), /Hash mismatch/);
});
