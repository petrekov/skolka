// Rozstříhá arch obrázků na bílém pozadí na jednotlivé průhledné PNG.
//
//   node scripts/slice-sheet.mjs <arch.png> <cilova-slozka> <sloupce>x<radky> jmeno1,jmeno2,...
//   (nebo místo mřížky počty v řádcích, např. 2,4,2;
//    nebo blobs:3 = najdi 3 největší souvislé postavy, i když se jejich obrysy vodorovně překrývají)
//
// Pozadí = bílé pixely spojené s okrajem archu (flood fill), takže bílé části uvnitř
// obrázků (vousy, křídla) zůstanou neprůhledné. Mřížka se hledá podle prázdných pruhů.
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const [, , src, outDir, gridArg, namesArg] = process.argv
if (!src || !outDir || !gridArg || !namesArg) {
  console.error('Použití: node scripts/slice-sheet.mjs arch.png public/img/dopis 4x3 a,b,c,...')
  process.exit(1)
}
const BLOBS = gridArg.startsWith('blobs:') ? Number(gridArg.slice(6)) : 0
const PER_ROW = BLOBS ? [BLOBS] : gridArg.includes('x')
  ? (() => {
      const [c, r] = gridArg.split('x').map(Number)
      return Array(r).fill(c)
    })()
  : gridArg.split(',').map(Number)
const ROWS = PER_ROW.length
const COLS = Math.max(...PER_ROW)
const names = namesArg.split(',')
const MAX_SIDE = Number(process.env.MAX_SIDE ?? 512)
const WHITE_LO = 228 // pod touto hodnotou (min kanál) už to není pozadí
const WHITE_HI = 248 // nad touto hodnotou je pozadí zcela průhledné

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width
const H = info.height
const px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
const whiteish = new Uint8Array(W * H)
for (let i = 0; i < W * H; i++) {
  const [r, g, b] = px(i)
  const mn = Math.min(r, g, b)
  const mx = Math.max(r, g, b)
  whiteish[i] = mn > WHITE_LO && mx - mn < 22 ? 1 : 0
}

// flood fill pozadí od okrajů
const bg = new Uint8Array(W * H)
const q = new Int32Array(W * H)
let qh = 0
let qt = 0
const push = (i) => {
  if (!bg[i] && whiteish[i]) {
    bg[i] = 1
    q[qt++] = i
  }
}
for (let x = 0; x < W; x++) {
  push(x)
  push((H - 1) * W + x)
}
for (let y = 0; y < H; y++) {
  push(y * W)
  push(y * W + W - 1)
}
while (qh < qt) {
  const i = q[qh++]
  const x = i % W
  const y = (i / W) | 0
  if (x > 0) push(i - 1)
  if (x < W - 1) push(i + 1)
  if (y > 0) push(i - W)
  if (y < H - 1) push(i + W)
}

// uzavřené čistě bílé díry (např. mezi uchem košíku a ovocem) – taky pozadí,
// ale jen velké a skoro dokonale bílé, aby vousy a křídla s jemným stínováním zůstaly
const HOLE_MIN_AREA = Number(process.env.HOLE_MIN_AREA ?? 3000)
const HOLE_PURITY = Number(process.env.HOLE_PURITY ?? 0.7)
const seen = new Uint8Array(W * H)
let holes = 0
for (let s = 0; s < W * H; s++) {
  if (bg[s] || seen[s] || !whiteish[s]) continue
  const comp = []
  let pure = 0
  qh = qt = 0
  q[qt++] = s
  seen[s] = 1
  while (qh < qt) {
    const i = q[qh++]
    comp.push(i)
    if (Math.min(...px(i)) >= 252) pure++
    const x = i % W
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
      if (j >= 0 && j < W * H && !seen[j] && !bg[j] && whiteish[j]) {
        seen[j] = 1
        q[qt++] = j
      }
    }
  }
  if (process.env.DEBUG && comp.length >= HOLE_MIN_AREA) console.log("díra?", comp.length, (pure / comp.length).toFixed(2), comp[0] % W, (comp[0] / W) | 0)
  if (comp.length >= HOLE_MIN_AREA && pure / comp.length > HOLE_PURITY) {
    for (const i of comp) bg[i] = 1
    holes++
  }
}
console.log('průhledné díry:', holes)

// rozdělení na pruhy podle prázdných řádků/sloupců
function splits(counts, k) {
  const NOISE = 3
  let first = counts.findIndex((c) => c > NOISE)
  let last = counts.length - 1 - [...counts].reverse().findIndex((c) => c > NOISE)
  const gaps = []
  let start = -1
  for (let i = first; i <= last; i++) {
    if (counts[i] <= NOISE) {
      if (start < 0) start = i
    } else if (start >= 0) {
      gaps.push([start, i - 1])
      start = -1
    }
  }
  gaps.sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
  const cuts = gaps
    .slice(0, k - 1)
    .map(([a, b]) => Math.round((a + b) / 2))
    .sort((a, b) => a - b)
  if (cuts.length < k - 1) throw new Error(`Nenašel jsem ${k} oddělené pruhy (jen ${cuts.length + 1}).`)
  const edges = [first, ...cuts, last + 1]
  return edges.slice(0, -1).map((e, i) => [e, edges[i + 1]])
}

const cells = []
let ownerOf = null // u režimu blobs: který obrázek vlastní daný pixel
if (BLOBS) {
  const label = new Int32Array(W * H).fill(-1)
  const comps = []
  for (let s0 = 0; s0 < W * H; s0++) {
    if (bg[s0] || label[s0] >= 0) continue
    const id = comps.length
    const c = { id, n: 0, x0: W, x1: 0, y0: H, y1: 0, sx: 0, sy: 0 }
    qh = qt = 0
    q[qt++] = s0
    label[s0] = id
    while (qh < qt) {
      const i = q[qh++]
      const x = i % W
      const y = (i / W) | 0
      c.n++
      c.sx += x
      c.sy += y
      if (x < c.x0) c.x0 = x
      if (x > c.x1) c.x1 = x
      if (y < c.y0) c.y0 = y
      if (y > c.y1) c.y1 = y
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < W * H && !bg[j] && label[j] < 0) {
          label[j] = id
          q[qt++] = j
        }
    }
    comps.push(c)
  }
  const main = [...comps].sort((a, b) => b.n - a.n).slice(0, BLOBS)
  main.sort((a, b) => a.sx / a.n - b.sx / b.n)
  // drobné kousky (oddělené špičky, jiskry) přiřadit postavě, do jejíhož rámečku padnou
  const owner = new Int32Array(comps.length).fill(-1)
  main.forEach((m, k) => (owner[m.id] = k))
  for (const c of comps) {
    if (owner[c.id] >= 0) continue
    const cx = c.sx / c.n
    const cy = c.sy / c.n
    const k = main.findIndex((m) => cx >= m.x0 && cx <= m.x1 && cy >= m.y0 && cy <= m.y1)
    if (k >= 0) owner[c.id] = k
  }
  ownerOf = new Int32Array(W * H).fill(-1)
  for (let i = 0; i < W * H; i++) if (label[i] >= 0) ownerOf[i] = owner[label[i]]
  for (const m of main) cells.push({ x0: m.x0, x1: m.x1 + 1, y0: m.y0, y1: m.y1 + 1 })
} else {
  const rowCounts = new Array(H).fill(0)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!bg[y * W + x]) rowCounts[y]++
  const rows = splits(rowCounts, ROWS)
  for (const [ri, [y0, y1]] of rows.entries()) {
    const colCounts = new Array(W).fill(0)
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) if (!bg[y * W + x]) colCounts[x]++
    for (const [x0, x1] of splits(colCounts, PER_ROW[ri])) cells.push({ x0, x1, y0, y1 })
  }
}

fs.mkdirSync(outDir, { recursive: true })
const previews = []
for (let n = 0; n < cells.length && n < names.length; n++) {
  const c = cells[n]
  // přesný ořez na obsah buňky
  let bx0 = c.x1
  let bx1 = c.x0
  let by0 = c.y1
  let by1 = c.y0
  for (let y = c.y0; y < c.y1; y++)
    for (let x = c.x0; x < c.x1; x++)
      if (!bg[y * W + x] && (!ownerOf || ownerOf[y * W + x] === n)) {
        if (x < bx0) bx0 = x
        if (x > bx1) bx1 = x
        if (y < by0) by0 = y
        if (y > by1) by1 = y
      }
  const pad = 6
  bx0 = Math.max(0, bx0 - pad)
  by0 = Math.max(0, by0 - pad)
  bx1 = Math.min(W - 1, bx1 + pad)
  by1 = Math.min(H - 1, by1 + pad)
  const w = bx1 - bx0 + 1
  const h = by1 - by0 + 1
  const out = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (by0 + y) * W + bx0 + x
      const o = (y * w + x) * 4
      let [r, g, b] = px(i)
      let a = 255
      if (ownerOf && !bg[i] && ownerOf[i] !== n) {
        // kousek sousední postavy – pryč
        a = 0
      } else if (bg[i]) {
        const mn = Math.min(r, g, b)
        const t = Math.min(1, Math.max(0, (WHITE_HI - mn) / (WHITE_HI - WHITE_LO)))
        a = Math.round(t * 255)
        if (a > 0) {
          // odečíst bílou z poloprůhledného okraje (bez světlé svatozáře)
          const af = a / 255
          r = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - af)) / af)))
          g = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - af)) / af)))
          b = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - af)) / af)))
        }
      }
      out[o] = r
      out[o + 1] = g
      out[o + 2] = b
      out[o + 3] = a
    }
  const file = path.join(outDir, `${names[n]}.webp`)
  const img = sharp(out, { raw: { width: w, height: h, channels: 4 } }).resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
  await img.clone().webp({ quality: 88, alphaQuality: 100 }).toFile(file)
  previews.push({ file, name: names[n] })
  console.log(`${names[n]}: ${w}x${h} -> ${file}`)
}

// náhled na tmavém pozadí pro kontrolu průhlednosti
const T = 256
const sheet = sharp({ create: { width: T * COLS, height: T * ROWS, channels: 4, background: '#2a1650' } })
const comps = await Promise.all(
  previews.map(async (p, i) => ({
    input: await sharp(p.file).resize(T - 16, T - 16, { fit: 'inside' }).toBuffer(),
    left: (i % COLS) * T + 8,
    top: Math.floor(i / COLS) * T + 8,
  })),
)
const previewFile = path.join(path.dirname(src), `_preview-${path.basename(outDir)}.png`)
await sheet.composite(comps).png().toFile(previewFile)
console.log('náhled:', previewFile)
