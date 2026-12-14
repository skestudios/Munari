import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';

// The zip writer lives inline in app/munari.html (the app is one file), between two markers.
const src = readFileSync(new URL('../app/munari.html', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('/*zip:start*/'), src.indexOf('/*zip:end*/'));
const { makeZip, codeParts, componentFiles, slug } = new Function(`${block}; return { makeZip, codeParts, componentFiles, slug };`)();

// Independent reader: walks the central directory and checks every CRC.
function unzip(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), dec = new TextDecoder();
  const eocd = u8.length - 22;
  assert.equal(dv.getUint32(eocd, true), 0x06054b50);
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const out = {};
  for (let i = 0; i < n; i++) {
    assert.equal(dv.getUint32(p, true), 0x02014b50);
    const crc = dv.getUint32(p + 16, true), size = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    assert.equal(dv.getUint32(lo, true), 0x04034b50);
    const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u8.subarray(start, start + size);
    assert.equal(crc32(data), crc, name + ' crc');
    out[name] = dec.decode(data); p += 46 + nl;
  }
  return out;
}

test('zip holds index.html and style.css and reads back exactly', () => {
  const c = { n: 'Pill <toggle> & "more"', html: '<button>Hi ★</button>', css: '.a{color:red}' };
  const z = unzip(makeZip(componentFiles(c)));
  assert.deepEqual(Object.keys(z), ['index.html', 'style.css']);
  assert.match(z['index.html'], /<link rel="stylesheet" href="style.css">/);
  assert.match(z['index.html'], /<button>Hi ★<\/button>/);
  assert.match(z['style.css'], /\.a\{color:red\}/);
  assert.doesNotMatch(z['index.html'], /<toggle>/);
});

test('built-in components split their code into html and css', () => {
  const c = { n: 'Switch', code: '<label class="sw">\n  <input type="checkbox">\n  <i></i>\n</label>\n\n.sw i{width:48px;\n  border-radius:14px}\ninput:checked+i{background:#34c759}' };
  const p = codeParts(c);
  assert.equal(p.html, '<label class="sw">\n  <input type="checkbox">\n  <i></i>\n</label>');
  assert.match(p.css, /^\.sw i\{width:48px;/);
  assert.match(p.css, /#34c759\}$/);
  assert.equal(codeParts({ code: '<b>x</b>' }).css, '');
  assert.equal(codeParts({ html: '<b>x</b>', css: '' }).css, '');
});

test('empty css still produces a valid zip, and names are safe', () => {
  const z = unzip(makeZip(componentFiles({ n: 'X', html: '<i>1</i>', css: '' })));
  assert.ok('style.css' in z);
  assert.equal(slug('Hard-shadow buttons!'), 'hard-shadow-buttons');
  assert.equal(slug('★★★'), 'component');
});

test('every built-in component downloads with both html and css', () => {
  const m = [...src.matchAll(/\{n:'([^']+)'[^\n]*\n?[\s\S]*?code:`([\s\S]*?)`\}/g)];
  assert.ok(m.length >= 8, 'found the built-in list');
  for (const [, n, code] of m) {
    const z = unzip(makeZip(componentFiles({ n, code })));
    assert.match(z['index.html'], /<body>\n\s*<[a-z]/, n + ' has html');
    assert.ok(z['style.css'].split('\n').filter(l => l.trim() && !l.startsWith('/*')).length > 0, n + ' has css');
  }
});

test('a component with JavaScript downloads with script.js, linked from index.html', () => {
  const z = unzip(makeZip(componentFiles({ n: 'Pulse', html: '<b class="p">x</b>', css: '.p{color:red}', js: "document.querySelector('.p').onclick=()=>1" })));
  assert.deepEqual(Object.keys(z), ['index.html', 'style.css', 'script.js']);
  assert.match(z['index.html'], /<script src="script.js"><\/script>\n<\/body>/);
  assert.match(z['script.js'], /onclick/);
  assert.equal('script.js' in unzip(makeZip(componentFiles({ n: 'Plain', html: '<b>x</b>', css: '' }))), false);
});

test('a React component downloads source/ and a plain preview/, with a README', () => {
  const c = { n: 'Pill', lang: 'react', langName: 'React', html: '<b class="p">x</b>', css: '.p{color:red}', js: 'let a=1',
    files: [{ name: 'Pill.jsx', code: 'export const Pill = () => <b>x</b>;' }, { name: 'Pill.css', code: '.p{color:red}' }] };
  const z = unzip(makeZip(componentFiles(c)));
  assert.deepEqual(Object.keys(z), ['preview/index.html', 'preview/style.css', 'preview/script.js', 'source/Pill.jsx', 'source/Pill.css', 'README.txt']);
  assert.match(z['source/Pill.jsx'], /export const Pill/);
  assert.match(z['preview/index.html'], /href="style.css"/);
  assert.match(z['README.txt'], /React/);
  assert.deepEqual(Object.keys(unzip(makeZip(componentFiles({ n: 'W', html: '<b>x</b>', css: '', lang: 'web', files: [] })))), ['index.html', 'style.css']);
});
