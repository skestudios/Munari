import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { LANGS, cleanFiles, parseFiles, langLabel, FILES } from '../public/assets/shared.js';
import { toRecord } from '../scripts/lib/export.mjs';
import { handle } from '../src/app.js';
import { memStore } from '../src/memstore.js';
import { homePage } from '../src/pages.js';

const ok = (lang, name, code = 'x') => cleanFiles(lang, [{ name, code }]);

test('every language accepts its own file types and nothing else', () => {
  const sample = { react: 'Button.jsx', vue: 'Card.vue', svelte: 'Card.svelte', angular: 'card.ts', tailwind: 'card.html', webcomponent: 'card.js', swift: 'Card.swift', kotlin: 'Card.kt', flutter: 'card.dart', xml: 'card.xml', python: 'card.py', csharp: 'Card.cs', other: 'notes.md' };
  for (const l of LANGS.filter(l => l.id !== 'web')) {
    assert.ok(ok(l.id, sample[l.id]), l.id);
    assert.equal(ok(l.id, 'run.exe'), null, l.id + ' exe');
    assert.equal(ok(l.id, 'run.sh'), null, l.id + ' sh');
  }
  assert.equal(ok('swift', 'Card.kt'), null);
  assert.equal(ok('react', 'Button.jsx').length, 1);
});

test('file names, sizes and counts are policed', () => {
  for (const bad of ['../x.jsx', 'a/b.jsx', 'a\\b.jsx', '.hidden.jsx', 'x..jsx', ' ', '', 'x.jsx.', 'con\0.jsx', 'a'.repeat(41) + '.jsx'])
    assert.equal(ok('react', bad), null, JSON.stringify(bad));
  assert.equal(cleanFiles('react', []), null);                                  // other languages need at least one file
  assert.equal(cleanFiles('web', [{ name: 'a.js', code: 'x' }]), null);          // plain web has no source files
  assert.deepEqual(cleanFiles('web', []), []);
  assert.equal(cleanFiles('nope', []), null);
  assert.equal(ok('react', 'A.jsx', 'x'.repeat(FILES.code + 1)), null);
  assert.equal(ok('react', 'A.jsx', '   \n'), null);
  assert.equal(ok('react', 'A.jsx', 'a\0b'), null);
  const many = n => Array.from({ length: n }, (_, i) => ({ name: `F${i}.jsx`, code: 'x' }));
  assert.equal(cleanFiles('react', many(FILES.max)).length, FILES.max);
  assert.equal(cleanFiles('react', many(FILES.max + 1)), null);
  assert.equal(cleanFiles('react', [{ name: 'A.jsx', code: 'x' }, { name: 'a.JSX', code: 'y' }]), null);   // repeated name
  const big = Array.from({ length: 4 }, (_, i) => ({ name: `F${i}.jsx`, code: 'x'.repeat(7000) }));
  assert.equal(cleanFiles('react', big), null);                                  // over the 24,000 total
  assert.equal(cleanFiles('react', 'not a list'), null);
  assert.equal(cleanFiles('react', [{ name: 5, code: 'x' }]), null);
  assert.equal(cleanFiles('react', [{ name: 'A.jsx', code: 'a\r\nb' }])[0].code, 'a\nb');
  assert.deepEqual(parseFiles('not json'), []);
  assert.equal(langLabel('swift'), 'Swift / SwiftUI');
});

const body = o => JSON.stringify({ username: 'alice', name: 'Pill button', cat: 'Buttons', v: 40, html: '<button class="b">Go</button>', css: '.b{color:red}', license: true, ...o });
const post = (s, o, un) => handle(new Request('https://munari.test/api/components', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '5.5.5.5' }, body: body({ ...(un ? { username: un } : {}), ...o }) }), s, 1e12, { ALLOW_ANONYMOUS: '1', ADMIN_KEY: 'k'.repeat(32) });

test('the API stores source files as text, refuses bad ones, and keeps the preview', async () => {
  const s = memStore();
  const files = [{ name: 'Pill.jsx', code: 'export const Pill = () => <button>Go</button>;' }];
  assert.equal((await post(s, { lang: 'react', files: [{ name: 'Pill.exe', code: 'MZ' }] })).status, 400);
  assert.equal((await post(s, { lang: 'react', files: [] })).status, 400);
  assert.equal((await post(s, { lang: 'web', files })).status, 400);
  assert.equal((await post(s, { lang: 'react', files, html: '' })).status, 400);       // still needs the HTML preview
  const r = await post(s, { lang: 'react', files });
  assert.equal(r.status, 201);
  const c = s.state.comps[0];
  assert.equal(c.lang, 'react');
  assert.deepEqual(JSON.parse(c.files), files);
  assert.equal((await post(s, { lang: 'klingon' }, 'bobby')).status, 201);               // unknown language falls back to web
  assert.equal(s.state.comps.find(x => x.username === 'bobby').lang, 'web');
});

test('source code is only ever escaped text on the Explorer page', () => {
  const evil = [{ name: 'A.jsx', code: '</pre><script>alert(1)</script><img src=x onerror=alert(2)>' }];
  const row = { id: 'ca', username: 'alice', name: 'P', cat: 'Buttons', v: 1, html: '<b>x</b>', css: '', js: '', lang: 'react', files: JSON.stringify(evil), tags: '', descr: '' };
  const h = homePage([row, { ...row, id: 'cb', lang: 'web', files: '' }], {});
  assert.doesNotMatch(h, /<script>alert|<img src=x/);
  assert.match(h, /&lt;script&gt;alert\(1\)/);
});

test('the weekly export carries language and files, and drops a bad row', () => {
  const row = { id: 'c' + 'a'.repeat(12), username: 'alice', name: 'Pill', cat: 'Buttons', v: 40, html: '<b>x</b>', css: '', js: '', created_at: 1, descr: '', tags: '' };
  const files = [{ name: 'Pill.swift', code: 'struct Pill: View { var body: some View { Text("x") } }' }];
  const rec = toRecord({ ...row, lang: 'swift', files: JSON.stringify(files) });
  assert.equal(rec.lang, 'swift'); assert.deepEqual(rec.files, files);
  assert.equal('lang' in toRecord({ ...row, lang: 'web', files: '' }), false);          // old shards stay byte-identical
  assert.equal('lang' in toRecord(row), false);
  assert.equal(toRecord({ ...row, lang: 'swift', files: JSON.stringify([{ name: 'x.exe', code: 'x' }]) }), null);
  assert.equal(toRecord({ ...row, lang: 'swift', files: '' }), null);
});

test('the app uses the same language rules as the server', () => {
  const app = readFileSync(new URL('../app/munari.html', import.meta.url), 'utf8');
  const blk = app.slice(app.indexOf('/*files:start*/'), app.indexOf('/*files:end*/'));
  const f = new Function(`${blk}; return { cleanFiles, LANG_IDS, langLabel };`)();
  assert.deepEqual(f.LANG_IDS, LANGS.map(l => l.id));
  const corpus = [['react', [{ name: 'A.jsx', code: 'x' }]], ['react', [{ name: 'A.exe', code: 'x' }]], ['swift', []], ['web', []], ['web', [{ name: 'a.js', code: 'x' }]], ['vue', [{ name: '../a.vue', code: 'x' }]], ['kotlin', [{ name: 'A.kt', code: 'a\r\nb' }]], ['react', [{ name: 'A.jsx', code: 'x' }, { name: 'a.jsx', code: 'y' }]]];
  for (const [l, fl] of corpus) assert.deepEqual(f.cleanFiles(l, fl), cleanFiles(l, fl), l + JSON.stringify(fl));
  assert.equal(f.langLabel('kotlin'), langLabel('kotlin'));
});
