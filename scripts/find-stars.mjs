// Souhvězdí z obrázku na černém pozadí: najde jasné hvězdičky a udělá průhledné pozadí.
//
//   node scripts/find-stars.mjs <vstup.png> <vystup.webp> <hvezdy.json> [prah=215] [sirka=1000]
//
// Průhlednost = jas pixelu (černá zmizí, záře zůstane poloprůhledná). Hvězdy = souvislé skupiny
// skoro bílých pixelů (všechny kanály nad prahem); uloží se jejich středy v rozsahu 0–1,
// seřazené shora dolů (hlava se rozsvítí první).
import sharp from 'sharp'
import fs from 'node:fs'

sharp.cache(false)
const [, , src, out, json, thrArg, widthArg] = process.argv
if (!src || !out || !json) {
  console.error('Použití: node scripts/find-stars.mjs vstup.png vystup.webp hvezdy.json [prah] [sirka]')
  process.exit(1)
}
const THR = Number(thrArg ?? 170)
const WARM = Number(process.env.WARM ?? 12)
const WIDTH = Number(widthArg ?? 1000)

const { data, info } = await sharp(src).resize({ width: WIDTH }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height

// 1) hvězdy: nejjasnější místa (lokální maxima rozmazaného jasu), teplé barvy (bílé odlesky v očích ne)
const { data: L } = await sharp(src).resize({ width: WIDTH }).removeAlpha().greyscale().blur(2.2).raw().toBuffer({ resolveWithObject: true })
const R = Math.round(W * 0.011)
const cand = []
for (let y = R; y < H - R; y++)
  for (let x = R; x < W - R; x++) {
    const v = L[y * W + x]
    if (v < THR) continue
    let max = true
    for (let dy = -R; dy <= R && max; dy++) for (let dx = -R; dx <= R; dx++) if (L[(y + dy) * W + x + dx] > v) { max = false; break }
    if (!max) continue
    // teplota barvy v okolí 7×7
    let warm = 0, n = 0
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const i = ((y + dy) * W + x + dx) * 3; warm += data[i] - data[i + 2]; n++ }
    if (warm / n < WARM) continue
    cand.push({ x, y, v })
  }
const minD = W * 0.022
const merged = []
for (const s of cand.sort((a, b) => b.v - a.v)) if (!merged.some((m) => Math.hypot(m.x - s.x, m.y - s.y) < minD)) merged.push(s)
const stars = merged.sort((a, b) => a.y - b.y)
const blobs = cand
const med = R

// 2) průhledné pozadí: alfa = jas, barva se „odpremultiplikuje“
const rgba = Buffer.alloc(W * H * 4)
for (let i = 0; i < W * H; i++) {
  const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2]
  const a = Math.max(r, g, b)
  const k = a > 0 ? 255 / a : 0
  rgba[i * 4] = Math.min(255, r * k)
  rgba[i * 4 + 1] = Math.min(255, g * k)
  rgba[i * 4 + 2] = Math.min(255, b * k)
  rgba[i * 4 + 3] = a < 12 ? 0 : a
}
await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toFile(out)
fs.writeFileSync(json, JSON.stringify({ w: W, h: H, stars: stars.map((s) => [+(s.x / W).toFixed(4), +(s.y / H).toFixed(4)]) }, null, 1))
console.log(`${W}x${H}, hvězd: ${stars.length} (skupin celkem ${blobs.length}, medián plochy ${med})`)
