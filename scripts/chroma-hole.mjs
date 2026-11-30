// Z obrázku (už s průhledným pozadím) vyřízne oblast vybarvenou čistou zelenou (#00FF00)
// a vypíše její rámeček v poměrných souřadnicích – sem se pak kreslí tekutina.
//
//   node scripts/chroma-hole.mjs public/img/ui/kotel.webp
import sharp from 'sharp'
import fs from 'node:fs'

const [, , file] = process.argv
const { data, info } = await sharp(fs.readFileSync(file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height
let x0 = W
let x1 = 0
let y0 = H
let y1 = 0
let n = 0
for (let i = 0; i < W * H; i++) {
  const r = data[i * 4]
  const g = data[i * 4 + 1]
  const b = data[i * 4 + 2]
  // zelená převládá → díra (s měkkým okrajem podle toho, jak moc je zelená)
  const green = g - Math.max(r, b)
  if (green > 60 && g > 120) {
    const k = Math.min(1, (green - 60) / 80)
    data[i * 4 + 3] = Math.round(data[i * 4 + 3] * (1 - k))
    // zbytek odstínu bez zeleného nádechu
    data[i * 4 + 1] = Math.max(r, b)
    if (k > 0.5) {
      const x = i % W
      const y = (i / W) | 0
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      n++
    }
  }
}
await sharp(data, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 100 }).toBuffer().then((b) => fs.writeFileSync(file, b))


const hole = { cx: (x0 + x1) / 2 / W, cy: (y0 + y1) / 2 / H, rx: (x1 - x0) / 2 / W, ry: (y1 - y0) / 2 / H, aspect: W / H }
console.log(JSON.stringify({ pixels: n, ...Object.fromEntries(Object.entries(hole).map(([k, v]) => [k, Number(v.toFixed(4))])) }))
