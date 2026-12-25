import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIZES = [16, 32, 48, 128];
const OUT_DIR = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(OUT_DIR, { recursive: true });

// CRC32 helper for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter: None
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function roundedRectSDF(x, y, cx, cy, hw, hh, r) {
  const dx = Math.abs(x - cx) - hw + r;
  const dy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 1.1 / size;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      // Normalized coords in [0, 1]
      const u = (px + 0.5) / size;
      const v = (py + 0.5) / size;

      // Background rounded square
      const bgDist = roundedRectSDF(u, v, 0.5, 0.5, 0.46, 0.46, 0.22);
      const bgAlpha = 1 - smoothstep(-aa, aa, bgDist);

      // Calm sage-teal to deep slate-teal gradient
      const g = clamp((u * 0.45 + v * 0.75) * 0.9);
      let r = 64 * (1 - g) + 33 * g;
      let gr = 145 * (1 - g) + 94 * g;
      let b = 138 * (1 - g) + 102 * g;

      // Subtle warm glow top-left
      const glow = Math.exp(-((u - 0.3) ** 2 + (v - 0.25) ** 2) / 0.14) * 0.22;
      r = r + (235 - r) * glow;
      gr = gr + (248 - gr) * glow;
      b = b + (242 - b) * glow;

      // Concentric calm infinity / two overlapping gentle rings + soft center dot
      const dxL = u - 0.37;
      const dxR = u - 0.63;
      const dy = v - 0.5;
      const dL = Math.hypot(dxL, dy);
      const dR = Math.hypot(dxR, dy);

      const strokeW = size <= 16 ? 0.068 : 0.056;
      const ringR = 0.165;
      const ringDistL = Math.abs(dL - ringR) - strokeW * 0.5;
      const ringDistR = Math.abs(dR - ringR) - strokeW * 0.5;

      const ringAlphaL = 1 - smoothstep(-aa, aa, ringDistL);
      const ringAlphaR = 1 - smoothstep(-aa, aa, ringDistR);

      // Soft warm cream dot in the center intersection
      const centerDist = Math.hypot(u - 0.5, v - 0.5) - (size <= 16 ? 0.075 : 0.062);
      const centerAlpha = 1 - smoothstep(-aa, aa, centerDist);

      // Blend left ring (soft cream-white)
      if (ringAlphaL > 0) {
        const a = ringAlphaL * 0.94;
        r = r * (1 - a) + 247 * a;
        gr = gr * (1 - a) + 245 * a;
        b = b * (1 - a) + 237 * a;
      }

      // Blend right ring (soft sage-mint white)
      if (ringAlphaR > 0) {
        const a = ringAlphaR * 0.88;
        r = r * (1 - a) + 207 * a;
        gr = gr * (1 - a) + 239 * a;
        b = b * (1 - a) + 228 * a;
      }

      // Blend center focus dot (soft warm amber-peach)
      if (centerAlpha > 0) {
        const a = centerAlpha * 0.98;
        r = r * (1 - a) + 244 * a;
        gr = gr * (1 - a) + 196 * a;
        b = b * (1 - a) + 132 * a;
      }

      const idx = (py * size + px) * 4;
      rgba[idx] = Math.round(clamp(r / 255) * 255);
      rgba[idx + 1] = Math.round(clamp(gr / 255) * 255);
      rgba[idx + 2] = Math.round(clamp(b / 255) * 255);
      rgba[idx + 3] = Math.round(clamp(bgAlpha) * 255);
    }
  }

  return encodePNG(size, size, rgba);
}

for (const size of SIZES) {
  const buf = renderIcon(size);
  const outPath = path.join(OUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(outPath, buf);
  console.log(`Generated ${outPath} (${buf.length} bytes)`);
}
