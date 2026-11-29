import fs from "fs";
import path from "path";
import zlib from "zlib";
import { build as esbuild } from "esbuild";

const rootDir = process.cwd();
const distDir = path.resolve(rootDir, "dist");
const iconsDir = path.join(distDir, "icons");
fs.mkdirSync(iconsDir, { recursive: true });

await Promise.all([
  esbuild({
    entryPoints: [path.join(rootDir, "src/extension/content.ts")],
    bundle: true,
    format: "iife",
    target: "chrome110",
    minify: true,
    outfile: path.join(distDir, "content.js")
  }),
  esbuild({
    entryPoints: [path.join(rootDir, "src/extension/background.ts")],
    bundle: true,
    format: "iife",
    target: "chrome110",
    minify: true,
    outfile: path.join(distDir, "background.js")
  })
]);
console.log("[postbuild] Bundled self-contained content.js and background.js");

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const crcVal = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createShieldPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const center = size / 2;
  const radius = size * 0.24;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Rounded square mask
      const dx = Math.max(0, Math.abs(x + 0.5 - center) - (center - radius));
      const dy = Math.max(0, Math.abs(y + 0.5 - center) - (center - radius));
      const dist = Math.hypot(dx, dy);

      if (dist <= radius) {
        // Emerald green shield icon matching the compact UI
        const t = y / size;
        const r = Math.round(69 - t * 20);
        const g = Math.round(179 - t * 35);
        const b = Math.round(107 - t * 25);

        // Simple white shield silhouette in center
        const nx = (x + 0.5 - center) / (size * 0.28);
        const ny = (y + 0.5 - center) / (size * 0.30);
        const inShield =
          Math.abs(nx) <= 1.0 &&
          ny >= -0.95 &&
          ny <= 0.95 &&
          (ny < 0.1 || Math.abs(nx) <= 1.0 - (ny - 0.1) * 0.95);

        if (inShield) {
          raw[idx] = 255;
          raw[idx + 1] = 251;
          raw[idx + 2] = 247;
          raw[idx + 3] = 255;
        } else {
          raw[idx] = r;
          raw[idx + 1] = g;
          raw[idx + 2] = b;
          raw[idx + 3] = 255;
        }
      } else {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

for (const s of [16, 48, 128]) {
  fs.writeFileSync(path.join(iconsDir, `icon${s}.png`), createShieldPng(s));
}

console.log("[postbuild] Generated extension icons in dist/icons/");
