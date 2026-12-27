// Custom minimalist commuter route & milestone icon for AT Pendlerpauschale Calc.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      // Clean commuter route glyph: two distance nodes connected by a highway line + alpine ridge bar
      const dTop = Math.hypot(nx - 0.30, ny - 0.34);
      const dBot = Math.hypot(nx - 0.70, ny - 0.66);
      const nodeRing = (dTop >= 0.065 && dTop <= 0.12) || (dBot >= 0.065 && dBot <= 0.12);
      const nodeCore = dTop <= 0.045 || dBot <= 0.045;
      // Diagonal route bar from (0.35, 0.38) to (0.65, 0.62)
      const dx = 0.30;
      const dy = 0.24;
      const t = Math.max(0, Math.min(1, ((nx - 0.35) * dx + (ny - 0.38) * dy) / (dx * dx + dy * dy)));
      const px = 0.35 + t * dx;
      const py = 0.38 + t * dy;
      const onRoute = Math.hypot(nx - px, ny - py) <= 0.036;
      // Horizontal milestone ticks
      const tickTop = ny >= 0.23 && ny <= 0.27 && nx >= 0.52 && nx <= 0.78;
      const tickBot = ny >= 0.73 && ny <= 0.77 && nx >= 0.22 && nx <= 0.48;

      const ink = nodeRing || nodeCore || onRoute || tickTop || tickBot;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x2f5443, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
