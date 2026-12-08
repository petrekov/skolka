// Vyřízne postavy/předměty z archu na JEDNOBAREVNÉM (i tmavém) pozadí – barva se vezme z rohů.
//
//   node scripts/key-cut.mjs <arch.png> <cilova-slozka> jmeno1,jmeno2,...
//
// Pozadí = pixely podobné barvě rohů a spojené s okrajem (flood fill), takže tmavá místa
// uvnitř předmětů zůstanou. Kusy se seřadí po řádcích zleva doprava. MAX_SIDE = max. strana.
import sharp from 'sharp'
import path from 'node:path'
import fs from 'node:fs'

const [, , src, outDir, namesArg] = process.argv
const names = namesArg.split(',')
fs.mkdirSync(outDir, { recursive: true })
const MAX_SIDE = Number(process.env.MAX_SIDE ?? 600)
const NEAR = Number(process.env.NEAR ?? 26) // do této vzdálenosti barvy = čisté pozadí
const FAR = Number(process.env.FAR ?? 62) // od této vzdálenosti = předmět

const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height
const N = W * H
const corner = [0, W - 1, (H - 1) * W, N - 1, Math.floor(W / 2), (H - 1) * W + Math.floor(W / 2)]
const key = [0, 1, 2].map((c) => corner.reduce((s, i) => s + data[i * 3 + c], 0) / corner.length)
const dist = new Float32Array(N)
for (let i = 0; i < N; i++) dist[i] = Math.hypot(data[i * 3] - key[0], data[i * 3 + 1] - key[1], data[i * 3 + 2] - key[2])

// pozadí: flood fill od okraje přes pixely blízké barvě pozadí
const bg = new Uint8Array(N)
const q = new Int32Array(N)
let qh = 0
let qt = 0
const push = (i) => {
  if (!bg[i] && dist[i] < FAR) {
    bg[i] = 1
    q[qt++] = i
  }
}
for (let x = 0; x < W; x++) push(x), push((H - 1) * W + x)
for (let y = 0; y < H; y++) push(y * W), push(y * W + W - 1)
while (qh < qt) {
  const i = q[qh++]
  const x = i % W
  if (x > 0) push(i - 1)
  if (x < W - 1) push(i + 1)
  if (i >= W) push(i - W)
  if (i < N - W) push(i + W)
}

// uzavřené díry (uvnitř uch košíku apod.): větší souvislé plochy čisté barvy pozadí
const HOLE_MIN = Number(process.env.HOLE_MIN ?? 250)
const seenH = new Uint8Array(N)
for (let s = 0; s < N; s++) {
  if (bg[s] || seenH[s] || dist[s] >= NEAR) continue
  const region = [s]
  seenH[s] = 1
  for (let k = 0; k < region.length; k++) {
    const i = region[k]
    const x = i % W
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
      if (j >= 0 && j < N && !bg[j] && !seenH[j] && dist[j] < FAR) {
        seenH[j] = 1
        region.push(j)
      }
  }
  if (region.filter((i) => dist[i] < NEAR).length >= HOLE_MIN) for (const i of region) bg[i] = 1
}

// souvislé kusy popředí
const comp = new Int32Array(N).fill(-1)
const comps = []
for (let s = 0; s < N; s++) {
  if (bg[s] || comp[s] >= 0) continue
  const c = { id: comps.length, n: 0, x0: W, y0: H, x1: 0, y1: 0 }
  comps.push(c)
  qh = qt = 0
  q[qt++] = s
  comp[s] = c.id
  while (qh < qt) {
    const i = q[qh++]
    const x = i % W
    const y = (i / W) | 0
    c.n++
    if (x < c.x0) c.x0 = x
    if (x > c.x1) c.x1 = x
    if (y < c.y0) c.y0 = y
    if (y > c.y1) c.y1 = y
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
      if (j >= 0 && j < N && !bg[j] && comp[j] < 0) {
        comp[j] = c.id
        q[qt++] = j
      }
  }
}
comps.sort((a, b) => b.n - a.n)
const main = comps.slice(0, names.length)
// drobné kousky (plamínky, jiskry) připojit k nejbližšímu hlavnímu kusu
const owner = new Map(main.map((m) => [m.id, m]))
for (const c of comps.slice(names.length)) {
  if (c.n < 30) continue
  let best = null
  let bd = 40
  for (const m of main) {
    const dx = Math.max(m.x0 - c.x1, c.x0 - m.x1, 0)
    const dy = Math.max(m.y0 - c.y1, c.y0 - m.y1, 0)
    const d = Math.hypot(dx, dy)
    if (d < bd) (bd = d), (best = m)
  }
  if (best) {
    owner.set(c.id, best)
    Object.assign(best, { x0: Math.min(best.x0, c.x0), y0: Math.min(best.y0, c.y0), x1: Math.max(best.x1, c.x1), y1: Math.max(best.y1, c.y1) })
  }
}
// pořadí: po řádcích, zleva doprava
const rowH = H / 4
main.sort((a, b) => Math.round((a.y0 + a.y1) / 2 / rowH) - Math.round((b.y0 + b.y1) / 2 / rowH) || a.x0 - b.x0)

for (let n = 0; n < main.length; n++) {
  const m = main[n]
  const pad = 4
  const x0 = Math.max(0, m.x0 - pad)
  const y0 = Math.max(0, m.y0 - pad)
  const w = Math.min(W - 1, m.x1 + pad) - x0 + 1
  const h = Math.min(H - 1, m.y1 + pad) - y0 + 1
  const out = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y0 + y) * W + x0 + x
      const o = (y * w + x) * 4
      let a = 255
      if (bg[i]) a = Math.round(255 * Math.min(1, Math.max(0, (dist[i] - NEAR) / (FAR - NEAR))))
      else if (owner.get(comp[i]) !== m) a = 0
      let rgb = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]
      if (a > 0 && a < 255) {
        // odečíst barvu pozadí z poloprůhledného okraje
        const af = a / 255
        rgb = rgb.map((v, c) => Math.max(0, Math.min(255, Math.round((v - key[c] * (1 - af)) / af))))
      }
      out[o] = rgb[0]
      out[o + 1] = rgb[1]
      out[o + 2] = rgb[2]
      out[o + 3] = a
    }
  const file = path.join(outDir, names[n] + '.webp')
  await sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100 })
    .toFile(file)
  console.log(file, w, h)
}
