import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { logoPng, TARGETS } from '../scripts/make-icons.mjs';

// Decode our own 8-bit RGBA PNGs (filter 0 only) into a pixel getter.
function decode(png) {
  const size = png.readUInt32BE(16);
  const raw = inflateSync(Buffer.concat(idat(png)));
  return { size, at: (x, y) => [...raw.subarray(y * (size * 4 + 1) + 1 + x * 4, y * (size * 4 + 1) + 1 + x * 4 + 4)] };
}
function idat(png) {
  const out = []; let i = 8;
  while (i < png.length) { const len = png.readUInt32BE(i), type = png.toString('ascii', i + 4, i + 8); if (type === 'IDAT') out.push(png.subarray(i + 8, i + 8 + len)); i += 12 + len; }
  return out;
}

test('the "any" icon keeps the logo\'s rounded corners and is transparent outside them', () => {
  const p = decode(logoPng(256, 'any'));
  assert.equal(p.at(0, 0)[3], 0, 'canvas corner is transparent');
  assert.equal(p.at(128, 128)[3], 255);
  assert.deepEqual(p.at(128, 40).slice(0, 3), [0, 0, 0], 'body is black');
  const edge = p.at(30, 30); // just inside the body\'s rounded corner
  assert.ok(edge[3] < 255, 'the body corner is rounded, not square');
});

test('full-bleed icons are fully opaque so iOS and maskable launchers never show gaps', () => {
  const p = decode(logoPng(192, 'full'));
  for (const [x, y] of [[0, 0], [191, 0], [0, 191], [191, 191], [96, 0]]) assert.equal(p.at(x, y)[3], 255);
});

test('the adaptive foreground is transparent at the corners and its background is solid black', () => {
  const fg = decode(logoPng(216, 'foreground')), bg = decode(logoPng(216, 'background'));
  assert.equal(fg.at(0, 0)[3], 0);
  assert.deepEqual(bg.at(100, 100), [0, 0, 0, 255]);
  assert.deepEqual(fg.at(108, 100).slice(0, 3), [255, 255, 255]);
});

test('the mark stays inside the adaptive-icon safe circle (66 of 108)', () => {
  const n = 216, p = decode(logoPng(n, 'foreground')), r = n * (66 / 108) / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (p.at(x, y)[3] === 0) continue;
    if (p.at(0, y)[3] > 0 && p.at(n - 1, y)[3] > 0) continue; // the cut line runs edge to edge on purpose
    assert.ok(Math.hypot(x + .5 - n / 2, y + .5 - n / 2) <= r + 1, `pixel ${x},${y} is outside the safe zone`);
  }
});

test('the manifest lists separate "any" and "maskable" icons and all of them are generated', () => {
  const m = JSON.parse(readFileSync(new URL('../public/app/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.ok(m.icons.some(i => i.purpose === 'maskable') && m.icons.some(i => i.purpose === 'any'));
  assert.ok(m.icons.every(i => !/any maskable/.test(i.purpose)), 'no combined "any maskable" entries');
  const made = TARGETS.map(t => t[0].split('/').pop());
  for (const i of m.icons) assert.ok(made.includes(i.src), i.src + ' is generated');
});
