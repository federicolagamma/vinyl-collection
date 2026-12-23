// Draws the app icon (a record with an orange label) as PNGs, no dependencies.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [11, 10, 9], VINYL = [22, 20, 18], GROOVE = [40, 37, 33], LABEL = [255, 122, 61], HOLE = [11, 10, 9]

function pixel(x, y, size, padding) {
  const c = size / 2, r = (size / 2) * (1 - padding)
  const d = Math.hypot(x - c, y - c) / r
  if (d > 1) return BG
  if (d < 0.06) return HOLE
  if (d < 0.36) return LABEL
  if (d < 0.39) return BG
  const ring = Math.floor(d * 40) % 3 === 0
  // soft highlight sweep
  const a = Math.atan2(y - c, x - c)
  const shine = Math.max(0, Math.cos(2 * (a + 0.8))) ** 8 * 18
  const base = ring ? GROOVE : VINYL
  return base.map((v) => Math.min(255, v + shine))
}

function png(size, padding) {
  const ss = 3 // supersampling for smooth edges
  const raw = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0]
      for (let i = 0; i < ss; i++) for (let j = 0; j < ss; j++) {
        const p = pixel(x + (i + 0.5) / ss, y + (j + 0.5) / ss, size, padding)
        acc[0] += p[0]; acc[1] += p[1]; acc[2] += p[2]
      }
      const o = y * (size * 3 + 1) + 1 + x * 3
      raw[o] = acc[0] / ss / ss; raw[o + 1] = acc[1] / ss / ss; raw[o + 2] = acc[2] / ss / ss
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data])
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
    return Buffer.concat([len, td, c])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

const out = new URL('../public/', import.meta.url)
writeFileSync(new URL('icon-192.png', out), png(192, 0.12))
writeFileSync(new URL('icon-512.png', out), png(512, 0.12))
writeFileSync(new URL('icon-maskable-512.png', out), png(512, 0.26))
writeFileSync(new URL('apple-touch-icon.png', out), png(180, 0.14))
console.log('icons written')
