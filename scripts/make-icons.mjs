import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = -1;
  for (let i = 0; i < buffer.length; i += 1) c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const put = (x, y, [r, g, b, a = 255]) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    rgba[i] = r;
    rgba[i + 1] = g;
    rgba[i + 2] = b;
    rgba[i + 3] = a;
  };
  const rect = (x0, y0, x1, y1, color) => {
    for (let y = Math.round(y0); y < Math.round(y1); y += 1) {
      for (let x = Math.round(x0); x < Math.round(x1); x += 1) put(x, y, color);
    }
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const glow = 1 - Math.min(1, Math.hypot(x - size * 0.2, y - size * 0.15) / (size * 0.9));
      put(x, y, [6 + Math.round(glow * 8), 10 + Math.round(glow * 14), 17 + Math.round(glow * 18)]);
    }
  }

  const inset = size * (maskable ? 0.17 : 0.07);
  const area = size - inset * 2;
  const px = (fraction) => inset + fraction * area;

  // Grade sutil
  for (const fraction of [0.28, 0.5, 0.72]) {
    rect(px(0.06), px(fraction), px(0.94), px(fraction) + Math.max(1, size * 0.004), [22, 38, 54]);
  }

  const candles = [
    { x: 0.27, body: [0.46, 0.7], wick: [0.33, 0.79], color: [255, 93, 122] },
    { x: 0.5, body: [0.34, 0.61], wick: [0.2, 0.73], color: [46, 230, 167] },
    { x: 0.73, body: [0.18, 0.46], wick: [0.09, 0.6], color: [46, 230, 167] },
  ];

  for (const candle of candles) {
    const center = px(candle.x);
    const wickW = Math.max(2, size * 0.012);
    rect(
      center - wickW / 2,
      px(candle.wick[0]),
      center + wickW / 2,
      px(candle.wick[1]),
      candle.color,
    );
    const bodyW = area * 0.14;
    rect(center - bodyW / 2, px(candle.body[0]), center + bodyW / 2, px(candle.body[1]), candle.color);
  }

  // Marca de leitura (linha de entrada)
  rect(px(0.06), px(0.14), px(0.34), px(0.14) + Math.max(2, size * 0.012), [255, 194, 71]);

  return encodePng(size, size, rgba);
}

mkdirSync('icons', { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(`icons/icon-${size}.png`, makeIcon(size));
}
writeFileSync('icons/icon-180.png', makeIcon(180));
writeFileSync('icons/icon-maskable-512.png', makeIcon(512, true));
console.log('ícones gerados em icons/');
