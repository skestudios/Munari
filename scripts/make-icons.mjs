// Generates every app icon and splash image (PNG) from the Munari logo geometry. No dependencies.
// Run by `wrangler deploy` (see wrangler.toml), `npm run build` and the build workflows,
// so binary images never need to be committed.
//
// The logo is a black rounded square with a white cut across it and a white plug-and-stem mark.
// One icon shape does not fit every phone, so there are four kinds:
//   any       the real logo: rounded corners, transparent outside (web "any", desktop)
//   full      opaque black square, mark inside the safe area (iOS, legacy Android, maskable)
//   adaptive  Android adaptive icon: transparent white mark + plain black background layer
//   splash    the real logo centred on a plain screen
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Logo shapes in the original 775 x 808 artwork space: [x, y, width, height, corner radius].
const BODY = [240, 200, 775, 808, 200];
const CUT = [240, 457, 775, 23, 0];
const MARK = [[568, 357, 121, 334, 6], [614, 690, 26, 88, 0], [415, 777, 424, 69, 6]];
// The mark (everything except the cut) spans x 415..839, y 357..846; its centre is the point we centre on.
const MARK_CENTER = [627, 601.5];
const BODY_CENTER = [627.5, 604];

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};
function encodePng(size, rgba) {
  const stride = size * 4 + 1, raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) { raw[y * stride] = 0; rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4); }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Anti-aliased coverage (0..1) of a rounded rectangle at pixel (px, py). Everything is in output pixels. */
function coverage(px, py, cx, cy, hx, hy, r) {
  const qx = Math.abs(px - cx) - (hx - r), qy = Math.abs(py - cy) - (hy - r);
  const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  return Math.min(1, Math.max(0, 0.5 - d));
}

/**
 * Draws the logo onto a size x size canvas.
 *   bg      [r,g,b,a] canvas colour (a=0 for transparent)
 *   body    [r,g,b] colour of the rounded square, or null to skip it
 *   ink     [r,g,b] colour of the cut and the mark
 *   bodyH   body height as a fraction of the canvas (only with a body that is not full-bleed)
 *   full    true: the body fills the whole canvas and the cut runs edge to edge
 *   markK   scale of the mark in canvas fraction per artwork unit (full / adaptive modes)
 *   cut     draw the cut across the icon
 */
function draw(size, { bg = [0, 0, 0, 0], body = [0, 0, 0], ink = [255, 255, 255], bodyH = 0.86, full = false, markK = 0.00115, cut = true }) {
  const px = Buffer.alloc(size * size * 4);
  let k, ox, oy, shapes;
  if (full || !body) {
    k = markK * size;
    ox = size / 2 - MARK_CENTER[0] * k; oy = size / 2 - MARK_CENTER[1] * k;
  } else {
    k = bodyH * size / BODY[3];
    ox = size / 2 - BODY_CENTER[0] * k; oy = size / 2 - BODY_CENTER[1] * k;
  }
  const rect = ([x, y, w, h, r]) => [ox + (x + w / 2) * k, oy + (y + h / 2) * k, w * k / 2, h * k / 2, r * k];
  const bodyR = body && !full ? rect(BODY) : null;
  const markR = MARK.map(rect);
  // In full-bleed mode the cut is longer than the canvas so no gap can show at the edges.
  const cutR = cut ? (full || !body ? [size / 2, oy + (CUT[1] + CUT[3] / 2) * k, size, CUT[3] * k / 2, 0] : rect(CUT)) : null;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const X = x + 0.5, Y = y + 0.5;
    let r = bg[0], g = bg[1], b = bg[2], a = bg[3] / 255;
    const over = (col, cov) => {
      if (cov <= 0) return;
      const na = cov + a * (1 - cov);
      r = (col[0] * cov + r * a * (1 - cov)) / na; g = (col[1] * cov + g * a * (1 - cov)) / na; b = (col[2] * cov + b * a * (1 - cov)) / na; a = na;
    };
    let clip = 1;
    if (body) over(body, bodyR ? coverage(X, Y, ...bodyR) : 1);
    if (bodyR) clip = coverage(X, Y, ...bodyR);
    let ink_ = 0;
    for (const m of markR) ink_ = Math.max(ink_, coverage(X, Y, ...m));
    if (cutR) ink_ = Math.max(ink_, coverage(X, Y, ...cutR) * clip);
    over(ink, ink_);
    const i = (y * size + x) * 4;
    px[i] = Math.round(r); px[i + 1] = Math.round(g); px[i + 2] = Math.round(b); px[i + 3] = Math.round(a * 255);
  }
  return px;
}

const BLACK = [0, 0, 0], WHITE = [255, 255, 255];
export const KINDS = {
  // The real logo with rounded corners. Transparent outside the shape.
  any: size => draw(size, { bodyH: 0.88 }),
  // Opaque black square, mark inside the 80% maskable safe circle. The launcher or iOS does the rounding.
  full: size => draw(size, { bg: [0, 0, 0, 255], full: true, markK: 0.00118 }),
  // Android adaptive foreground: only the mark, inside the 66/108 safe circle. Cut runs edge to edge.
  foreground: size => draw(size, { body: null, full: true, markK: 0.00092 }),
  // Android adaptive background: solid black.
  background: size => draw(size, { bg: [0, 0, 0, 255], body: null, cut: false, markK: 0 }),
  // Splash screens: the real logo on a plain screen.
  splash: size => draw(size, { bg: [244, 246, 249, 255], bodyH: 0.2 }),
  splashDark: size => draw(size, { bg: [11, 13, 16, 255], body: WHITE, ink: [11, 13, 16], bodyH: 0.2 }),
};

/** PNG bytes for one kind at one size. */
export function logoPng(size, kind = 'any') {
  return encodePng(size, KINDS[kind](size));
}

export const TARGETS = [
  // Web app (manifest "any" and "maskable") and Apple home screen.
  ['public/app/icon-192.png', 192, 'any'],
  ['public/app/icon-512.png', 512, 'any'],
  ['public/app/icon-maskable-192.png', 192, 'full'],
  ['public/app/icon-maskable-512.png', 512, 'full'],
  ['public/app/apple-touch-icon.png', 180, 'full'],
  // Desktop (Electron).
  ['wrappers/desktop/build/icon.png', 1024, 'any'],
  // Mobile (Capacitor Assets): Android adaptive icon, legacy/iOS icon, splash screens.
  ['wrappers/mobile/assets/icon-only.png', 1024, 'full'],
  ['wrappers/mobile/assets/icon-foreground.png', 1024, 'foreground'],
  ['wrappers/mobile/assets/icon-background.png', 1024, 'background'],
  ['wrappers/mobile/assets/splash.png', 2732, 'splash'],
  ['wrappers/mobile/assets/splash-dark.png', 2732, 'splashDark'],
];

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [path, size, kind] of TARGETS) {
    const file = resolve(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, logoPng(size, kind));
  }
  console.log(`${TARGETS.length} icons written`);
}
