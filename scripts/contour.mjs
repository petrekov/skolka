// Obrys průhledného PNG (vykrojený perníček) jako lomená čára v souřadnicích 0..1 vůči obrázku.
//
//   node scripts/contour.mjs <slozka-s-png> <vystup.json> [pocet-bodu]
//
// Vezme největší souvislou neprůhlednou plochu, obejde její vnější okraj (Moore neighbor tracing),
// trochu ho vyhladí a rozdělí na stejně dlouhé úseky. Používá se pro obtahování tvaru prstem.
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const [, , dir, out, nArg] = process.argv
const N = Number(nArg ?? 140)
const SIDE = 220 // obrys se hledá ve zmenšeném obrázku – stačí to a je to rychlé

const result = {}
for (const file of fs.readdirSync(dir).filter((f) => /\.(png|webp)$/.test(f)).sort()) {
  const img = sharp(path.join(dir, file))
  const meta = await img.metadata()
  const k = SIDE / Math.max(meta.width, meta.height)
  const W = Math.round(meta.width * k) + 2
  const H = Math.round(meta.height * k) + 2
  const { data } = await img
    .resize(W - 2, H - 2)
    .extend({ top: 1, bottom: 1, left: 1, right: 1, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const m = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) m[i] = data[i * 4 + 3] > 110 ? 1 : 0

  // jen největší souvislá plocha
  const lab = new Int32Array(W * H)
  let best = 0
  let bestN = 0
  let cur = 0
  const q = new Int32Array(W * H)
  for (let i = 0; i < W * H; i++) {
    if (!m[i] || lab[i]) continue
    cur++
    let h = 0
    let t = 0
    q[t++] = i
    lab[i] = cur
    while (h < t) {
      const p = q[h++]
      const x = p % W
      for (const n of [p - 1, p + 1, p - W, p + W]) {
        if (n < 0 || n >= W * H || lab[n] || !m[n]) continue
        if ((n === p - 1 && x === 0) || (n === p + 1 && x === W - 1)) continue
        lab[n] = cur
        q[t++] = n
      }
    }
    if (t > bestN) {
      bestN = t
      best = cur
    }
  }
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && lab[y * W + x] === best

  // Moore neighbor tracing
  let sx = -1
  let sy = -1
  outer: for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (on(x, y)) {
        sx = x
        sy = y
        break outer
      }
  const dirs = [
    [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
  ]
  const pts = [[sx, sy]]
  let x = sx
  let y = sy
  let d = 6 // přišli jsme shora
  for (let guard = 0; guard < W * H * 4; guard++) {
    let found = false
    for (let j = 0; j < 8; j++) {
      const nd = (d + 6 + j) % 8 // začni hledat vlevo od směru, odkud jsme přišli
      const nx = x + dirs[nd][0]
      const ny = y + dirs[nd][1]
      if (on(nx, ny)) {
        x = nx
        y = ny
        d = nd
        found = true
        break
      }
    }
    if (!found || (x === sx && y === sy)) break
    pts.push([x, y])
  }

  // vyhlazení (klouzavý průměr) a převzorkování na N stejně vzdálených bodů
  const L = pts.length
  const sm = pts.map((_, i) => {
    let ax = 0
    let ay = 0
    const R = 3
    for (let j = -R; j <= R; j++) {
      const p = pts[(i + j + L) % L]
      ax += p[0]
      ay += p[1]
    }
    return [ax / (2 * R + 1), ay / (2 * R + 1)]
  })
  const cum = [0]
  for (let i = 1; i <= L; i++) {
    const a = sm[i - 1]
    const b = sm[i % L]
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const total = cum[L]
  const res = []
  let s = 0
  for (let i = 0; i < N; i++) {
    const want = (i / N) * total
    while (cum[s + 1] < want) s++
    const a = sm[s]
    const b = sm[(s + 1) % L]
    const f = (want - cum[s]) / (cum[s + 1] - cum[s] || 1)
    const px = a[0] + (b[0] - a[0]) * f - 1
    const py = a[1] + (b[1] - a[1]) * f - 1
    res.push([+(px / (W - 2)).toFixed(4), +(py / (H - 2)).toFixed(4)])
  }
  result[path.basename(file).replace(/\.\w+$/, '')] = { w: meta.width, h: meta.height, pts: res }
  console.log(file, L, 'bodů okraje')
}
fs.writeFileSync(out, JSON.stringify(result))
