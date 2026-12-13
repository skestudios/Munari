// Generates the app icons (PNG) from the Munari logo geometry. No dependencies.
// Run by `wrangler deploy` (see wrangler.toml), `npm run build` and the build workflows,
// so binary images never need to be committed.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Logo shapes in the original 775 x 808 artwork space: [x, y, width, height].
const SHAPES = [[240, 457, 775, 23], [568, 357, 121, 334], [614, 690, 26, 88], [415, 777, 424, 69]];
const CENTER = [627.5, 604];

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

/** A square black PNG with the white logo, scaled so it keeps a safe margin (usable as a maskable icon). */
export function logoPng(size, scale = 0.78) {
  const k = scale * size / 808, stride = size * 3 + 1, raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) raw[y * stride] = 0; // filter: none
  for (const [x, y, w, h] of SHAPES) {
    const x0 = Math.round(size / 2 + (x - CENTER[0]) * k), x1 = Math.round(size / 2 + (x + w - CENTER[0]) * k);
    const y0 = Math.round(size / 2 + (y - CENTER[1]) * k), y1 = Math.round(size / 2 + (y + h - CENTER[1]) * k);
    for (let py = Math.max(0, y0); py < Math.min(size, Math.max(y1, y0 + 1)); py++) {
      raw.fill(255, py * stride + 1 + Math.max(0, x0) * 3, py * stride + 1 + Math.min(size, Math.max(x1, x0 + 1)) * 3);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

export const TARGETS = [
  ['public/app/icon-192.png', 192],
  ['public/app/icon-512.png', 512],
  ['public/app/apple-touch-icon.png', 180],
  ['wrappers/desktop/build/icon.png', 1024],
  ['wrappers/mobile/assets/icon.png', 1024],
];

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [path, size] of TARGETS) {
    const file = resolve(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, logoPng(size));
  }
  console.log(`${TARGETS.length} icons written`);
}
