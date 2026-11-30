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

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function sdRoundRect(nx, ny, hw, hh, r) {
  const dx = Math.abs(nx) - hw + r;
  const dy = Math.abs(ny) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

// Precompute 80 segments for a sleek, symmetrical 2:1 infinity loop (lemniscate)
const INF_STEPS = 80;
const INF_SEGS = [];
for (let i = 0; i < INF_STEPS; i++) {
  const t0 = (i / INF_STEPS) * Math.PI * 2;
  const t1 = ((i + 1) / INF_STEPS) * Math.PI * 2;
  const ax = 0.56 * Math.cos(t0);
  const ay = 0.28 * Math.sin(2 * t0);
  const bx = 0.56 * Math.cos(t1);
  const by = 0.28 * Math.sin(2 * t1);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  // Front strand: t in [0, pi] passes OVER back strand at center crossing
  const isFront = Math.sin((t0 + t1) * 0.5) >= 0;
  INF_SEGS.push({ ax, ay, dx, dy, len2, t0, t1, isFront });
}

function evalInfinity(px, py) {
  let dFront = 1e9;
  let uFront = 0;
  let dBack = 1e9;
  let uBack = 0;

  for (let i = 0; i < INF_STEPS; i++) {
    const s = INF_SEGS[i];
    const pax = px - s.ax;
    const pay = py - s.ay;
    const h = clamp((pax * s.dx + pay * s.dy) / s.len2, 0, 1);
    const d = Math.hypot(pax - s.dx * h, pay - s.dy * h);
    const u = (s.t0 + (s.t1 - s.t0) * h) / (Math.PI * 2);
    if (s.isFront) {
      if (d < dFront) {
        dFront = d;
        uFront = u;
      }
    } else {
      if (d < dBack) {
        dBack = d;
        uBack = u;
      }
    }
  }
  return { dFront, uFront, dBack, uBack };
}

// Smooth modern emerald -> cyan -> mint cyclic gradient along the loop
function ribbonColor(nx, ny, dist, radius) {
  const gradT = clamp((nx + 0.65) / 1.3, 0, 1);
  // Left (#34D399 emerald) -> Center (#10B981) -> Right (#06B6D4 cyan)
  let r, g, b;
  if (gradT < 0.5) {
    const k = gradT * 2;
    r = lerp(52, 16, k);
    g = lerp(211, 185, k);
    b = lerp(153, 129, k);
  } else {
    const k = (gradT - 0.5) * 2;
    r = lerp(16, 6, k);
    g = lerp(185, 196, k);
    b = lerp(129, 224, k);
  }

  // Sleek 3D cylindrical sheen across ribbon cross-section
  const core = clamp(1 - (dist / radius) * (dist / radius), 0, 1);
  const topBias = clamp(0.55 - ny * 0.6, 0, 1);
  const sheen = Math.pow(core, 1.6) * (0.28 + 0.25 * topBias);
  r = lerp(r, 235, sheen);
  g = lerp(g, 255, sheen);
  b = lerp(b, 250, sheen);

  return [r, g, b];
}

function createInfinityPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const samples = 4; // 4x4 supersampling for razor-sharp anti-aliasing
  const invSamples = 1 / (samples * samples);
  const pxScale = 2 / size;
  const ribbonRadius = size <= 20 ? 0.135 : 0.118;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;

    for (let x = 0; x < size; x++) {
      let accR = 0, accG = 0, accB = 0, accA = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;
          const nx = (px / size) * 2 - 1;
          const ny = (py / size) * 2 - 1;

          // 1. Modern dark squircle plate
          const dRect = sdRoundRect(nx, ny, 0.88, 0.88, 0.30);
          const plateAlpha = clamp(0.5 - dRect / (pxScale * 1.1), 0, 1);
          if (plateAlpha <= 0) continue;

          // Deep slate-obsidian vertical gradient (#1F2631 -> #12161D)
          const bgT = clamp((ny + 1) * 0.5, 0, 1);
          let r = lerp(31, 17, bgT);
          let g = lerp(38, 22, bgT);
          let b = lerp(49, 29, bgT);

          // Subtle ambient emerald-cyan radial glow behind the infinity symbol
          const glowDist = Math.hypot(nx * 0.85, ny * 1.2);
          const ambient = Math.pow(clamp(1 - glowDist / 0.95, 0, 1), 2.2) * 0.22;
          r = lerp(r, 16, ambient);
          g = lerp(g, 185, ambient);
          b = lerp(b, 155, ambient);

          // Crisp glass inner rim along top-left edge
          const rim = clamp(1 - Math.abs(dRect + pxScale * 1.5) / (pxScale * 2.0), 0, 1);
          const topLeft = clamp((-nx - ny) * 0.4 + 0.5, 0, 1);
          r += 55 * rim * topLeft * 0.45;
          g += 68 * rim * topLeft * 0.45;
          b += 85 * rim * topLeft * 0.45;

          // 2. Infinity ribbon — single continuous loop + center 3D crossing overlap
          const { dFront, dBack } = evalInfinity(nx, ny);
          const dMin = Math.min(dFront, dBack);

          // Soft neon drop glow around the ribbon
          const outerGlow = Math.exp(-Math.max(0, dMin - ribbonRadius) * 6.5) * 0.28;
          r = lerp(r, 20, outerGlow);
          g = lerp(g, 200, outerGlow);
          b = lerp(b, 165, outerGlow);

          // Base continuous seamless ribbon
          const baseMask = clamp(0.5 - (dMin - ribbonRadius) / (pxScale * 1.1), 0, 1);
          if (baseMask > 0) {
            let [br, bg, bb] = ribbonColor(nx, ny, dMin, ribbonRadius);
            // Smoothly blend crossing shadow & front-over-back only in the center X-crossing
            const centerZone = clamp(1 - Math.abs(nx) / 0.26, 0, 1);
            if (centerZone > 0 && dBack < ribbonRadius + pxScale * 2) {
              const crossShadow = clamp(1 - (dFront - ribbonRadius) / 0.14, 0, 1) * 0.55 * centerZone;
              const depthDim = (1 - 0.14 * centerZone) * (1 - crossShadow);
              br *= depthDim;
              bg *= depthDim;
              bb *= depthDim;
            }
            r = lerp(r, br, baseMask);
            g = lerp(g, bg, baseMask);
            b = lerp(b, bb, baseMask);

            // Redraw front strand cleanly on top only in center crossing
            if (centerZone > 0) {
              const frontMask = clamp(0.5 - (dFront - ribbonRadius) / (pxScale * 1.1), 0, 1) * centerZone;
              if (frontMask > 0) {
                const [fr, fg, fb] = ribbonColor(nx, ny, dFront, ribbonRadius);
                r = lerp(r, fr, frontMask);
                g = lerp(g, fg, frontMask);
                b = lerp(b, fb, frontMask);
              }
            }
          }

          accR += r * plateAlpha;
          accG += g * plateAlpha;
          accB += b * plateAlpha;
          accA += plateAlpha;
        }
      }

      const idx = rowStart + 1 + x * 4;
      const finalA = accA * invSamples;
      if (finalA > 0.002) {
        raw[idx] = Math.round(clamp(accR / accA, 0, 255));
        raw[idx + 1] = Math.round(clamp(accG / accA, 0, 255));
        raw[idx + 2] = Math.round(clamp(accB / accA, 0, 255));
        raw[idx + 3] = Math.round(clamp(finalA * 255, 0, 255));
      } else {
        raw[idx] = raw[idx + 1] = raw[idx + 2] = raw[idx + 3] = 0;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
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
  fs.writeFileSync(path.join(iconsDir, `icon${s}.png`), createInfinityPng(s));
}

console.log("[postbuild] Generated extension icons in dist/icons/");
