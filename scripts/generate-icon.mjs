import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Generates a minimalist modern tech-company 256x256 icon for Kairo (PNG + Windows ICO)
// Geometric Parallel Mark: crisp architectural vertical bar + two parallel diagonal blades forming an abstract "K"

const SIZE = 256;
const rgba = Buffer.alloc(SIZE * SIZE * 4);

function blendPixel(x, y, r, g, b, a) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE || a <= 0) return;
  const idx = (y * SIZE + x) * 4;
  const srcA = Math.min(1, a / 255);
  const dstA = rgba[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  rgba[idx] = Math.round((r * srcA + rgba[idx] * dstA * (1 - srcA)) / outA);
  rgba[idx + 1] = Math.round((g * srcA + rgba[idx + 1] * dstA * (1 - srcA)) / outA);
  rgba[idx + 2] = Math.round((b * srcA + rgba[idx + 2] * dstA * (1 - srcA)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

function sdRoundedBox(px, py, cx, cy, halfW, halfH, radius) {
  const dx = Math.abs(px - cx) - halfW + radius;
  const dy = Math.abs(py - cy) - halfH + radius;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

// Signed distance to a convex polygon (vertices in counter-clockwise or clockwise order)
function sdPolygon(px, py, verts) {
  let d = Infinity;
  let inside = false;
  const n = verts.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [xi, yi] = verts[i];
    const [xj, yj] = verts[j];

    const ex = xj - xi;
    const ey = yj - yi;
    const wx = px - xi;
    const wy = py - yi;
    const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    const dist = Math.hypot(wx - ex * t, wy - ey * t);
    if (dist < d) d = dist;

    const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside ? -d : d;
}

// Kairo Geometric Parallel Mark — matching viewBox 0..256 (8x scale of 0..32 SVG)
// 1. Left crisp parallel slanted pillar (slight 8deg architectural lean)
const stemPoly = [
  [70, 58],
  [100, 58],
  [92, 198],
  [62, 198],
];

// 2. Upper geometric parallel diagonal blade (rising up-right)
const upperBlade = [
  [154, 58],
  [192, 58],
  [130, 128],
  [98, 128],
];

// 3. Lower geometric parallel diagonal blade (descending down-right, crisp parallel offset)
const lowerBlade = [
  [118, 134],
  [150, 134],
  [196, 198],
  [158, 198],
];

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    // 1. Refined Obsidian Squircle Canvas (#131417 with subtle architectural top sheen)
    const dBg = sdRoundedBox(x, y, 128, 128, 116, 116, 56);
    if (dBg < 1.5) {
      const alpha = Math.max(0, Math.min(1, 0.5 - dBg)) * 255;
      const t = y / SIZE;
      const baseR = Math.round(28 - t * 10);
      const baseG = Math.round(30 - t * 10);
      const baseB = Math.round(35 - t * 11);
      blendPixel(x, y, baseR, baseG, baseB, alpha);
    }

    // Subtle hairline top-rim highlight
    const dRim = Math.abs(sdRoundedBox(x, y, 128, 128, 113, 113, 53)) - 0.8;
    if (dRim < 1 && dBg < 0) {
      const fade = Math.max(0, 1 - y / 180);
      const alpha = Math.max(0, Math.min(1, 0.5 - dRim)) * 55 * fade;
      blendPixel(x, y, 255, 255, 255, alpha);
    }

    // 2. Crisp Geometric Mark (rounded corners via slight -4px bevel smoothing)
    const dStem = sdPolygon(x, y, stemPoly) - 3.5;
    const dUpper = sdPolygon(x, y, upperBlade) - 3.5;
    const dLower = sdPolygon(x, y, lowerBlade) - 3.5;

    if (dStem < 1.2) {
      const a = Math.max(0, Math.min(1, 0.5 - dStem)) * 255;
      blendPixel(x, y, 252, 252, 254, a);
    }
    if (dUpper < 1.2) {
      const a = Math.max(0, Math.min(1, 0.5 - dUpper)) * 255;
      blendPixel(x, y, 252, 252, 254, a);
    }
    if (dLower < 1.2) {
      const a = Math.max(0, Math.min(1, 0.5 - dLower)) * 255;
      blendPixel(x, y, 178, 184, 196, a);
    }
  }
}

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
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rawRgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rawRgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeIcoFromPng(pngBuf) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);

  const entry = Buffer.alloc(16);
  entry[0] = 0;
  entry[1] = 0;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12);

  return Buffer.concat([header, entry, pngBuf]);
}

const outDir = path.resolve(process.cwd(), 'build');
const publicDir = path.resolve(process.cwd(), 'public');
const tauriIconsDir = path.resolve(process.cwd(), 'src-tauri', 'icons');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(tauriIconsDir, { recursive: true });
const pngBuffer = encodePng(SIZE, SIZE, rgba);
const icoBuffer = encodeIcoFromPng(pngBuffer);

fs.writeFileSync(path.join(outDir, 'icon.png'), pngBuffer);
fs.writeFileSync(path.join(outDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'icon.png'), pngBuffer);
fs.writeFileSync(path.join(tauriIconsDir, 'icon.png'), pngBuffer);
fs.writeFileSync(path.join(tauriIconsDir, 'icon.ico'), icoBuffer);
console.log('Generated Kairo icons in build/, public/, and src-tauri/icons/');
