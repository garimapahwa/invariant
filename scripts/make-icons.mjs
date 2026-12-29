/**
 * Draw the extension icons.
 *
 * A tiny PNG writer rather than a dependency: the icon is a rounded dark
 * square with a serif "I" cut out of it, which is a handful of filled
 * rectangles, so pulling in an image library for it would be silly.
 */

import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../apps/extension/public/icons");

const INK = [0x15, 0x18, 0x1c, 0xff];
const PAPER = [0xff, 0xff, 0xff, 0xff];
const CLEAR = [0, 0, 0, 0];

function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size, pixel) {
  // One filter byte (0 = none) per scanline, then RGBA.
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let p = 0;
  for (let y = 0; y < size; y++) {
    raw[p++] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x, y, size);
      raw[p++] = r;
      raw[p++] = g;
      raw[p++] = b;
      raw[p++] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Rounded square of ink, with a serif I in paper. */
function icon(x, y, size) {
  const r = size * 0.22;

  // Outside the rounded corners: transparent.
  const cx = Math.min(Math.max(x + 0.5, r), size - r);
  const cy = Math.min(Math.max(y + 0.5, r), size - r);
  const dx = x + 0.5 - cx;
  const dy = y + 0.5 - cy;
  if (dx * dx + dy * dy > r * r) return CLEAR;

  // The glyph: a stem with a slab at the top and the bottom.
  const u = size / 16;
  const stemW = Math.max(2 * u, 2);
  const slabW = 7 * u;
  const slabH = Math.max(1.6 * u, 1);

  const midX = size / 2;
  const top = 4.4 * u;
  const bottom = size - 4.4 * u;

  const inStem = Math.abs(x + 0.5 - midX) <= stemW / 2 && y + 0.5 >= top && y + 0.5 <= bottom;
  const inTop =
    Math.abs(x + 0.5 - midX) <= slabW / 2 && y + 0.5 >= top && y + 0.5 <= top + slabH;
  const inBottom =
    Math.abs(x + 0.5 - midX) <= slabW / 2 && y + 0.5 >= bottom - slabH && y + 0.5 <= bottom;

  return inStem || inTop || inBottom ? PAPER : INK;
}

mkdirSync(OUT, { recursive: true });
for (const size of [16, 48, 128]) {
  const file = join(OUT, `icon-${size}.png`);
  writeFileSync(file, png(size, icon));
  console.log(`wrote ${file}`);
}
