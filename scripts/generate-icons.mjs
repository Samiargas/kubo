import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([length, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderIcon(size, { maskable = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  // Maskable icons keep artwork strictly inside the 60% safe zone; standard icons fill 84%
  const scale = maskable ? 0.56 : 0.78;
  const stroke = size * 0.055 * scale;
  const cornerRadius = maskable ? 0 : size * 0.22;

  // Code chevron `< / >` geometry in normalized coords [-0.5, 0.5]
  const segments = [
    // Left `<`
    [-0.22, -0.22, -0.44, 0],
    [-0.44, 0, -0.22, 0.22],
    // Slash `/`
    [0.08, -0.28, -0.08, 0.28],
    // Right `>`
    [0.22, -0.22, 0.44, 0],
    [0.44, 0, 0.22, 0.22],
  ].map(([x1, y1, x2, y2]) => [
    cx + x1 * size * scale,
    cy + y1 * size * scale,
    cx + x2 * size * scale,
    cy + y2 * size * scale,
  ]);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;

      // Rounded rect alpha for standard icons; opaque full-bleed for maskable icons
      let bgAlpha = 1;
      if (!maskable && cornerRadius > 0) {
        const dx = Math.max(Math.abs(x + 0.5 - cx) - (size / 2 - cornerRadius), 0);
        const dy = Math.max(Math.abs(y + 0.5 - cy) - (size / 2 - cornerRadius), 0);
        const dist = Math.hypot(dx, dy) - cornerRadius;
        bgAlpha = Math.max(0, Math.min(1, 0.5 - dist));
      }

      if (bgAlpha <= 0) {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
        continue;
      }

      // Subtle diagonal gradient background (#0b1120 -> #172554)
      const grad = (x + y) / (2 * size);
      let r = Math.round(11 + grad * 12);
      let g = Math.round(17 + grad * 20);
      let b = Math.round(32 + grad * 52);

      // Draw `< / >` strokes
      let minDist = Infinity;
      let isSlash = false;
      for (let s = 0; s < segments.length; s++) {
        const [x1, y1, x2, y2] = segments[s];
        const d = distanceToSegment(x + 0.5, y + 0.5, x1, y1, x2, y2);
        if (d < minDist) {
          minDist = d;
          isSlash = s === 2;
        }
      }

      const glyphCoverage = Math.max(0, Math.min(1, stroke - minDist + 0.75));
      if (glyphCoverage > 0) {
        const fgR = isSlash ? 56 : 248;
        const fgG = isSlash ? 189 : 250;
        const fgB = isSlash ? 248 : 252;
        r = Math.round(r * (1 - glyphCoverage) + fgR * glyphCoverage);
        g = Math.round(g * (1 - glyphCoverage) + fgG * glyphCoverage);
        b = Math.round(b * (1 - glyphCoverage) + fgB * glyphCoverage);
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = Math.round(bgAlpha * 255);
    }
  }

  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

const targets = [
  { name: "icon-192x192.png", size: 192, maskable: false },
  { name: "icon-512x512.png", size: 512, maskable: false },
  { name: "icon-maskable-512x512.png", size: 512, maskable: true },
  { name: "apple-touch-icon.png", size: 180, maskable: true },
];

for (const target of targets) {
  const png = renderIcon(target.size, { maskable: target.maskable });
  const filePath = path.join(outDir, target.name);
  fs.writeFileSync(filePath, png);
  console.log(`Generated ${path.relative(process.cwd(), filePath)} (${png.length} bytes)`);
}
