import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const SOUNDS_DIR = path.join(ROOT, 'assets', 'sounds');
const IMAGES_DIR = path.join(ROOT, 'assets', 'images');

fs.mkdirSync(SOUNDS_DIR, { recursive: true });
fs.mkdirSync(IMAGES_DIR, { recursive: true });

// ---------- WAV Generator ----------
const SAMPLE_RATE = 44100;

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32); // block align
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

function addHarmonicTone(target, startSec, durationSec, freq, gain, partials = [1, 0.35, 0.14]) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const length = Math.floor(durationSec * SAMPLE_RATE);
  const attackSamples = Math.floor(0.025 * SAMPLE_RATE);
  const releaseSamples = Math.floor(Math.min(0.45, durationSec * 0.55) * SAMPLE_RATE);

  for (let i = 0; i < length; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= target.length) continue;
    const t = i / SAMPLE_RATE;

    // Smooth bell envelope: gentle attack + exponential decay + clean fade-out
    const attack = i < attackSamples ? i / attackSamples : 1;
    const decay = Math.exp(-t * 2.1);
    const tailFade =
      i > length - releaseSamples ? (length - i) / releaseSamples : 1;
    const env = attack * decay * tailFade;

    let sample = 0;
    for (let p = 0; p < partials.length; p++) {
      const ratio = p + 1;
      sample += partials[p] * Math.sin(2 * Math.PI * freq * ratio * t);
    }
    const norm = partials.reduce((acc, v) => acc + v, 0);
    target[idx] += (sample / norm) * env * gain;
  }
}

function normalizeAndFade(samples, peak = 0.88) {
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = maxAbs > 0 ? peak / maxAbs : 1;
  const fadeLen = Math.floor(0.02 * SAMPLE_RATE);
  for (let i = 0; i < samples.length; i++) {
    let s = samples[i] * scale;
    if (i < fadeLen) s *= i / fadeLen;
    if (i >= samples.length - fadeLen) s *= (samples.length - 1 - i) / fadeLen;
    samples[i] = s;
  }
  return samples;
}

// 1. ezan_chime.wav (~2.4s warm 3-note Hijaz-inspired harmonic chime: D5 - F#5 - A5)
{
  const duration = 2.4;
  const samples = new Float32Array(Math.floor(duration * SAMPLE_RATE));
  addHarmonicTone(samples, 0.0, 1.35, 587.33, 0.72, [1, 0.32, 0.14, 0.05]);
  addHarmonicTone(samples, 0.52, 1.45, 739.99, 0.68, [1, 0.28, 0.12, 0.04]);
  addHarmonicTone(samples, 1.04, 1.32, 880.0, 0.76, [1, 0.26, 0.1, 0.04]);
  // Soft warm drone harmonic underneath
  addHarmonicTone(samples, 0.0, 2.35, 293.66, 0.18, [1, 0.2]);
  writeWav(path.join(SOUNDS_DIR, 'ezan_chime.wav'), normalizeAndFade(samples, 0.84));
}

// 2. pre_alert.wav (~1.3s soft 2-note reminder: A4 -> E5)
{
  const duration = 1.3;
  const samples = new Float32Array(Math.floor(duration * SAMPLE_RATE));
  addHarmonicTone(samples, 0.0, 0.85, 440.0, 0.65, [1, 0.24, 0.08]);
  addHarmonicTone(samples, 0.38, 0.9, 659.25, 0.75, [1, 0.2, 0.06]);
  writeWav(path.join(SOUNDS_DIR, 'pre_alert.wav'), normalizeAndFade(samples, 0.78));
}

// 3. soft_bell.wav (~0.9s single warm bell: C5)
{
  const duration = 0.9;
  const samples = new Float32Array(Math.floor(duration * SAMPLE_RATE));
  addHarmonicTone(samples, 0.0, 0.88, 523.25, 0.8, [1, 0.3, 0.12, 0.05]);
  addHarmonicTone(samples, 0.0, 0.85, 1046.5, 0.22, [1, 0.1]);
  writeWav(path.join(SOUNDS_DIR, 'soft_bell.wav'), normalizeAndFade(samples, 0.8));
}

// ---------- PNG Generator (Pure Node.js) ----------
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function writePng(filePath, width, height, rgbaPixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type None
    rgbaPixels.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(filePath, png);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const srcA = Math.min(1, a);
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  const outR = (r * srcA + buf[idx] * dstA * (1 - srcA)) / outA;
  const outG = (g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA;
  const outB = (b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA;
  buf[idx] = clampByte(outR);
  buf[idx + 1] = clampByte(outG);
  buf[idx + 2] = clampByte(outB);
  buf[idx + 3] = clampByte(outA * 255);
}

function starDistance(px, py, cx, cy, outerR, innerR) {
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  // 8-point subtle geometric star radius modulation
  const pts = 8;
  const sector = (Math.PI * 2) / pts;
  const a = ((angle % sector) + sector) % sector;
  const half = sector / 2;
  const t = Math.abs(a - half) / half;
  const r = innerR + (outerR - innerR) * Math.pow(t, 1.35);
  return dist - r;
}

function renderIcon({
  size,
  bgColor = null,
  fgColor = [212, 168, 83], // #D4A853
  accentColor = [46, 139, 110], // #2E8B6E
  drawRing = false,
  drawGlow = false,
  monochrome = false,
  scale = 1,
}) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const aa = Math.max(1.2, size * 0.004);

  const outerR = size * 0.31 * scale;
  const innerR = size * 0.255 * scale;
  const innerOffsetX = size * 0.095 * scale;
  const innerOffsetY = -size * 0.045 * scale;

  const starCx = cx + size * 0.11 * scale;
  const starCy = cy - size * 0.075 * scale;
  const starOuter = size * 0.072 * scale;
  const starInner = size * 0.028 * scale;

  const ringR = size * 0.41 * scale;
  const ringThickness = Math.max(1.5, size * 0.01 * scale);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const distCenter = Math.hypot(dx, dy);

      if (bgColor) {
        // Subtle radial gradient for richness
        const grad = Math.max(0, 1 - distCenter / (size * 0.72));
        const r = bgColor[0] + grad * 11;
        const g = bgColor[1] + grad * 18;
        const b = bgColor[2] + grad * 22;
        buf[idx] = clampByte(r);
        buf[idx + 1] = clampByte(g);
        buf[idx + 2] = clampByte(b);
        buf[idx + 3] = 255;
      }

      if (drawGlow && !monochrome) {
        const glow = Math.exp(-Math.pow(distCenter / (size * 0.34), 2)) * 0.24;
        blendPixel(buf, idx, accentColor[0], accentColor[1], accentColor[2], glow);
      }

      if (drawRing && !monochrome) {
        const ringDist = Math.abs(distCenter - ringR);
        const ringAlpha = (1 - smoothstep(ringThickness - aa, ringThickness + aa, ringDist)) * 0.48;
        blendPixel(buf, idx, fgColor[0], fgColor[1], fgColor[2], ringAlpha);
      }

      // Crescent SDF: inside outer circle AND outside inner offset circle
      const dOuter = distCenter - outerR;
      const dInner = Math.hypot(x + 0.5 - (cx + innerOffsetX), y + 0.5 - (cy + innerOffsetY)) - innerR;
      const dCrescent = Math.max(dOuter, -dInner);
      const crescentAlpha = 1 - smoothstep(-aa, aa, dCrescent);
      if (crescentAlpha > 0) {
        blendPixel(buf, idx, fgColor[0], fgColor[1], fgColor[2], crescentAlpha);
      }

      // 8-point star SDF
      const dStar = starDistance(x + 0.5, y + 0.5, starCx, starCy, starOuter, starInner);
      const starAlpha = 1 - smoothstep(-aa, aa, dStar);
      if (starAlpha > 0) {
        blendPixel(buf, idx, fgColor[0], fgColor[1], fgColor[2], starAlpha);
      }
    }
  }

  return buf;
}

// 1. icon.png (1024x1024 — #0D1318 background, #D4A853 crescent & star, subtle emerald glow & ring)
writePng(
  path.join(IMAGES_DIR, 'icon.png'),
  1024,
  1024,
  renderIcon({
    size: 1024,
    bgColor: [13, 19, 24],
    fgColor: [212, 168, 83],
    accentColor: [46, 139, 110],
    drawRing: true,
    drawGlow: true,
    scale: 1.0,
  })
);

// 2. adaptive-icon.png (1024x1024 transparent background, safe zone centered)
writePng(
  path.join(IMAGES_DIR, 'adaptive-icon.png'),
  1024,
  1024,
  renderIcon({
    size: 1024,
    bgColor: null,
    fgColor: [212, 168, 83],
    drawRing: true,
    drawGlow: false,
    scale: 0.72,
  })
);

// 3. splash-icon.png (512x512 transparent background)
writePng(
  path.join(IMAGES_DIR, 'splash-icon.png'),
  512,
  512,
  renderIcon({
    size: 512,
    bgColor: null,
    fgColor: [212, 168, 83],
    drawRing: true,
    drawGlow: true,
    scale: 0.88,
  })
);

// 4. notification-icon.png (96x96 pure white alpha-masked crescent for Android status bar)
writePng(
  path.join(IMAGES_DIR, 'notification-icon.png'),
  96,
  96,
  renderIcon({
    size: 96,
    bgColor: null,
    fgColor: [255, 255, 255],
    drawRing: false,
    drawGlow: false,
    monochrome: true,
    scale: 1.18,
  })
);

console.log('Assets generated successfully.');
