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

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

// Smooth SDF for a modern curved security shield in normalized [-1, 1] space
function sdShield(nx, ny) {
  const ax = Math.abs(nx);
  // Top arch: slightly curved crown from y = -0.86 (center) to y = -0.72 (side)
  const topY = -0.86 + 0.14 * (ax / 0.78) * (ax / 0.78);
  const dTop = topY - ny;

  // Side & bottom tapered curve:
  // Upper side (y <= -0.15): gently curves inward from x = 0.78
  // Lower body (y > -0.15): smooth curved taper down to tip (0, 0.88)
  let halfWidth;
  if (ny <= -0.15) {
    const t = (ny + 0.72) / 0.57;
    halfWidth = 0.78 - 0.03 * Math.max(0, t);
  } else {
    const t = Math.max(0, Math.min(1.15, (ny + 0.15) / 1.03));
    halfWidth = 0.75 * (1 - Math.pow(t, 1.45));
  }
  const dSide = ax - halfWidth;
  const dBottom = ny - 0.88;

  return Math.max(dTop, dSide, dBottom);
}

function createShieldPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const samples = 4; // 4x4 supersampling for crisp anti-aliasing
  const invSamples = 1 / (samples * samples);
  const pxScale = 2 / size;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;

    for (let x = 0; x < size; x++) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;
          const nx = (px / size) * 2 - 1;
          const ny = (py / size) * 2 - 1;

          const d = sdShield(nx, ny);
          // Smooth edge coverage
          const alpha = Math.max(0, Math.min(1, 0.5 - d / (pxScale * 1.1)));

          if (alpha > 0) {
            // Diagonal emerald gradient (#34D399 -> #10B981 -> #059669)
            const gradT = Math.max(0, Math.min(1, (nx + 1) * 0.25 + (ny + 1) * 0.35));
            let r = 52 + (5 - 52) * gradT;
            let g = 211 + (150 - 211) * gradT;
            let b = 153 + (105 - 153) * gradT;

            // Subtle inner rim highlight near top/outer edge
            const rim = Math.max(0, 1 - Math.abs(d + pxScale * 1.6) / (pxScale * 2.2));
            if (ny < 0.2) {
              r += (167 - r) * rim * 0.35;
              g += (243 - g) * rim * 0.35;
              b += (208 - b) * rim * 0.35;
            }

            // Crisp white checkmark inside the shield
            const dCheck1 = sdSegment(nx, ny, -0.34, 0.02, -0.08, 0.28);
            const dCheck2 = sdSegment(nx, ny, -0.08, 0.28, 0.38, -0.24);
            const dCheck = Math.min(dCheck1, dCheck2) - 0.11;
            const checkMask = Math.max(0, Math.min(1, 0.5 - dCheck / (pxScale * 1.1)));

            r = r * (1 - checkMask) + 255 * checkMask;
            g = g * (1 - checkMask) + 255 * checkMask;
            b = b * (1 - checkMask) + 255 * checkMask;

            accR += r * alpha;
            accG += g * alpha;
            accB += b * alpha;
            accA += alpha;
          }
        }
      }

      const idx = rowStart + 1 + x * 4;
      const finalA = accA * invSamples;
      if (finalA > 0.002) {
        raw[idx] = Math.round(Math.min(255, accR / accA));
        raw[idx + 1] = Math.round(Math.min(255, accG / accA));
        raw[idx + 2] = Math.round(Math.min(255, accB / accA));
        raw[idx + 3] = Math.round(Math.min(255, finalA * 255));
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
