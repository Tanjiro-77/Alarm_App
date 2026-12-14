const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT_DIR = path.join(__dirname, '..', 'assets');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Minimal pure-JS PNG encoder (RGBA)
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function writePng(filePath, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(filePath, png);
  console.log(`Generated ${path.basename(filePath)} (${width}x${height}, ${(png.length / 1024).toFixed(1)} KB)`);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function distSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const b = c1 / c2;
  return Math.hypot(px - (ax + b * vx), py - (ay + b * vy));
}

function blendPixel(buf, idx, r, g, b, alpha) {
  const a = clamp01(alpha);
  if (a <= 0) return;
  const dstA = buf[idx + 3] / 255;
  const outA = a + dstA * (1 - a);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * a + buf[idx] * dstA * (1 - a)) / outA);
  buf[idx + 1] = Math.round((g * a + buf[idx + 1] * dstA * (1 - a)) / outA);
  buf[idx + 2] = Math.round((b * a + buf[idx + 2] * dstA * (1 - a)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function renderBrandEmblem(size, { transparentBg = false, monochromeWhite = false, scale = 1.0 }) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const unit = size * scale;

  const outerRingR = unit * 0.30;
  const ringThick = unit * 0.038;
  const earOffset = unit * 0.27;
  const earDistMax = unit * 0.36;
  const earDistMin = unit * 0.31;
  const handThick = unit * 0.028;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);

      if (!transparentBg) {
        // Deep obsidian studio backdrop with subtle warm crimson radial glow
        const glow = Math.max(0, 1 - d / (size * 0.58));
        const gSq = glow * glow * 0.22;
        buf[idx] = Math.round(9 + 225 * gSq);
        buf[idx + 1] = Math.round(11 + 25 * gSq);
        buf[idx + 2] = Math.round(16 + 52 * gSq);
        buf[idx + 3] = 255;
      }

      // Soft outer halo ring
      if (!monochromeWhite) {
        const haloAlpha = (1 - smoothstep(0, unit * 0.025, Math.abs(d - unit * 0.39))) * 0.28;
        blendPixel(buf, idx, 255, 59, 92, haloAlpha);
      }

      // Main crimson (or white monochrome) clock circle
      const ringAlpha = 1 - smoothstep(ringThick * 0.5 - 1.2, ringThick * 0.5 + 1.2, Math.abs(d - outerRingR));
      if (monochromeWhite) {
        blendPixel(buf, idx, 255, 255, 255, ringAlpha);
      } else {
        blendPixel(buf, idx, 255, 59, 92, ringAlpha);
      }

      // Twin top alarm bells (arcs at -135 deg and -45 deg)
      const angle = Math.atan2(dy, dx);
      const isLeftBell = angle > -2.65 && angle < -1.85;
      const isRightBell = angle > -1.29 && angle < -0.49;
      if (isLeftBell || isRightBell) {
        const bellBand = (1 - smoothstep(0, 1.5, d - earDistMax)) * smoothstep(0, 1.5, d - earDistMin);
        if (bellBand > 0) {
          if (monochromeWhite) blendPixel(buf, idx, 255, 255, 255, bellBand);
          else blendPixel(buf, idx, 255, 59, 92, bellBand);
        }
      }

      // Inner dark face (subtle contrast when not transparent/monochrome)
      if (!transparentBg && !monochromeWhite) {
        const innerFace = 1 - smoothstep(outerRingR - ringThick * 0.5 - 1, outerRingR - ringThick * 0.5 + 1, d);
        blendPixel(buf, idx, 15, 19, 29, innerFace * 0.92);
      }

      // Crisp white clock hands (10:10 aesthetic)
      const dHour = distSegment(x, y, cx, cy, cx - unit * 0.11, cy - unit * 0.11);
      const dMin = distSegment(x, y, cx, cy, cx + unit * 0.15, cy - unit * 0.16);
      const handDist = Math.min(dHour, dMin);
      const handAlpha = 1 - smoothstep(handThick * 0.5 - 1.0, handThick * 0.5 + 1.0, handDist);
      blendPixel(buf, idx, 255, 255, 255, handAlpha);

      // Center pivot dot
      const pivotAlpha = 1 - smoothstep(unit * 0.025, unit * 0.032, d);
      if (monochromeWhite) {
        blendPixel(buf, idx, 255, 255, 255, pivotAlpha);
      } else {
        blendPixel(buf, idx, 255, 59, 92, pivotAlpha);
      }

      // Bottom alarm legs
      const dLegL = distSegment(x, y, cx - unit * 0.18, cy + unit * 0.24, cx - unit * 0.24, cy + unit * 0.32);
      const dLegR = distSegment(x, y, cx + unit * 0.18, cy + unit * 0.24, cx + unit * 0.24, cy + unit * 0.32);
      const legAlpha = 1 - smoothstep(unit * 0.016, unit * 0.022, Math.min(dLegL, dLegR));
      if (monochromeWhite) {
        blendPixel(buf, idx, 255, 255, 255, legAlpha);
      } else {
        blendPixel(buf, idx, 255, 59, 92, legAlpha);
      }
    }
  }
  return buf;
}

writePng(path.join(OUT_DIR, 'icon.png'), 1024, 1024, renderBrandEmblem(1024, { transparentBg: false, scale: 0.95 }));
writePng(path.join(OUT_DIR, 'adaptive-icon.png'), 1024, 1024, renderBrandEmblem(1024, { transparentBg: true, scale: 0.72 }));
writePng(path.join(OUT_DIR, 'splash-icon.png'), 1024, 1024, renderBrandEmblem(1024, { transparentBg: true, scale: 0.68 }));
writePng(path.join(OUT_DIR, 'notification-icon.png'), 96, 96, renderBrandEmblem(96, { transparentBg: true, monochromeWhite: true, scale: 0.92 }));
