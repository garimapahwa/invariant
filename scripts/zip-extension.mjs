/**
 * Pack apps/extension/dist into a zip the demo site can hand out.
 *
 * Written by hand rather than shelling out to `zip`, so it behaves the same on
 * a Mac, on Linux and in Vercel's build image. Everything is stored with
 * deflate, which is what every unzip tool and Chrome's own loader expect.
 *
 * It refuses to write a zip from a dist folder that has no manifest, because a
 * download that unpacks into something Chrome will not load is worse than no
 * download at all.
 */

import { deflateRawSync } from "node:zlib";
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, "../apps/extension/dist");
const OUT = join(HERE, "../apps/web/public/invariant-extension.zip");

/* ---------------------------------------------------------------- *
 * CRC-32, the one the zip format uses
 * ---------------------------------------------------------------- */

const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/* ---------------------------------------------------------------- *
 * walking dist
 * ---------------------------------------------------------------- */

function walk(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, base));
    // Zip paths always use forward slashes, whatever the platform does.
    else out.push({ name: relative(base, full).split(sep).join("/"), full });
  }
  return out;
}

/* ---------------------------------------------------------------- *
 * the archive
 * ---------------------------------------------------------------- */

/** MS-DOS date and time, which is what a zip local header carries. */
function dosStamp(date) {
  const time =
    (Math.floor(date.getSeconds() / 2) & 0x1f) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getHours() & 0x1f) << 11);
  const day =
    (date.getDate() & 0x1f) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (((date.getFullYear() - 1980) & 0x7f) << 9);
  return { time, day };
}

function zip(entries) {
  const { time, day } = dosStamp(new Date());
  const locals = [];
  const central = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const body = readFileSync(entry.full);
    const deflated = deflateRawSync(body, { level: 9 });
    // Only store compressed if it actually helped.
    const stored = deflated.length >= body.length;
    const data = stored ? body : deflated;
    const method = stored ? 0 : 8;
    const sum = crc32(body);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // local file header
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0, 6); // flags
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(sum, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(body.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28); // extra field length
    locals.push(local, nameBuf, data);

    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0); // central directory header
    dir.writeUInt16LE(20, 4); // version made by
    dir.writeUInt16LE(20, 6); // version needed
    dir.writeUInt16LE(0, 8); // flags
    dir.writeUInt16LE(method, 10);
    dir.writeUInt16LE(time, 12);
    dir.writeUInt16LE(day, 14);
    dir.writeUInt32LE(sum, 16);
    dir.writeUInt32LE(data.length, 20);
    dir.writeUInt32LE(body.length, 24);
    dir.writeUInt16LE(nameBuf.length, 28);
    dir.writeUInt16LE(0, 30); // extra
    dir.writeUInt16LE(0, 32); // comment
    dir.writeUInt16LE(0, 34); // disk number
    dir.writeUInt16LE(0, 36); // internal attrs
    // External attributes: a plain 0644 file. `<<` works on signed 32-bit
    // values, so this has to be pushed back into unsigned range.
    dir.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    dir.writeUInt32LE(offset, 42);
    central.push(dir, nameBuf);

    offset += local.length + nameBuf.length + data.length;
  }

  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // end of central directory
  end.writeUInt16LE(0, 4); // this disk
  end.writeUInt16LE(0, 6); // disk with central directory
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([...locals, centralBuf, end]);
}

/* ---------------------------------------------------------------- *
 * run
 * ---------------------------------------------------------------- */

let entries;
try {
  entries = walk(DIST);
} catch {
  console.error("No apps/extension/dist. Run `npm run build -w @invariant/extension` first.");
  process.exit(1);
}

if (!entries.some((e) => e.name === "manifest.json")) {
  console.error("dist has no manifest.json — Chrome would refuse this. Not writing a zip.");
  process.exit(1);
}

/*
 * A content script is injected as a classic script, never a module, so a static
 * `import` at the top of content.js throws and the extension does nothing on
 * the page — it loads, reports no error, and the shortcut just never works.
 *
 * Rollup produces exactly that the moment both entries import the same module
 * and it hoists one into a shared chunk. It has happened once. Refuse to pack
 * it rather than ship a zip that installs cleanly and does nothing.
 */
{
  const content = entries.find((e) => e.name === "content.js");
  if (content) {
    const head = readFileSync(content.full, "utf8").slice(0, 2000);
    const bad = head.match(/^\s*import\s*[{*"']/) ?? head.match(/^\s*import\s+\w/);
    if (bad) {
      console.error(
        "content.js starts with an ES import, so Chrome will not run it:\n" +
          `  ${head.slice(0, 120)}…\n` +
          "Rollup has split a shared chunk out. Stop the entries sharing a module\n" +
          "(see the comment in apps/extension/src/background.ts) and build again.",
      );
      process.exit(1);
    }
  }
}

mkdirSync(dirname(OUT), { recursive: true });
const buf = zip(entries);
writeFileSync(OUT, buf);

console.log(`apps/web/public/invariant-extension.zip — ${entries.length} files, ${buf.length} bytes`);
for (const e of entries) console.log(`  ${e.name}`);
