// Odvozené obrázky pro Tři krále (spustit po výměně obrázků v public/img/kralove):
//   - duny.webp          popředí křižovatky (duny bez oblohy) – hlídač za nimi vykukuje
//   - domky/tma-<n>.webp zhasnutá verze každého domku ve vesnici, domky/snih.webp ztmavený sníh před nimi
//   - koruny/stin-*.webp tmavé siluety drahokamů (lůžka v koruně)
//   - krida.webp         zrnitá maska křídového písma
//
//   node scripts/kralove-derivaty.mjs
import sharp from 'sharp'
import fs from 'node:fs'

const DIR = 'public/img/kralove'
const raw = async (f) => {
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { d: data, W: info.width, H: info.height }
}
const save = (d, w, h, f, q = 88) => sharp(d, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: q, alphaQuality: 100 }).toFile(f)

// ---------- duny ----------
{
  const { d, W, H } = await raw(`assets-src/kralove/tk-krizovatka.png`)
  const y0 = Math.round(H * 0.15)
  const y1 = Math.round(H * 0.44)
  // hřeben duny v každém sloupci: první řádek, pod kterým už je 8 px za sebou „nemodrých“
  const crest = []
  for (let x = 0; x < W; x++) {
    let y = y0
    for (; y < y1; y++) {
      let ok = true
      for (let k = 0; k < 8 && ok; k++) {
        const i = ((y + k) * W + x) * 4
        ok = d[i] > 58 && d[i] > d[i + 2] * 0.62
      }
      if (ok) break
    }
    crest.push(y)
  }
  // vyhladit mediánem (hvězdy a šum)
  const smooth = crest.map((_, x) => {
    const w = crest.slice(Math.max(0, x - 5), x + 6).sort((a, b) => a - b)
    return w[w.length >> 1]
  })
  const h = y1 - y0
  const out = Buffer.alloc(W * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < W; x++) {
      const i = ((y + y0) * W + x) * 4
      const o = (y * W + x) * 4
      out[o] = d[i]
      out[o + 1] = d[i + 1]
      out[o + 2] = d[i + 2]
      out[o + 3] = Math.max(0, Math.min(255, (y + y0 - smooth[x] + 0.5) * 128))
    }
  await save(out, W, h, `${DIR}/duny.webp`, 85)
  console.log('duny', W, h, 'y', y0 / H, y1 / H)
}

// ---------- zhasnuté domky ----------
{
  const { d, W, H } = await raw(`assets-src/kralove/tk-vesnice.png`)
  fs.mkdirSync(`${DIR}/domky`, { recursive: true })
  const X = [0, 295, 573, 848, 1121, 1397, W]
  const WIN = [155, 437, 713, 985, 1259, 1533] // levý okraj skla (šířka 97, výška 540–628)
  const y0 = 350
  const y1 = 716
  for (let n = 0; n < 6; n++) {
    const w = X[n + 1] - X[n]
    const h = y1 - y0
    const out = Buffer.alloc(w * h * 4)
    const inSky = new Uint8Array(w).fill(4) // obloha = shora, dokud nejsou 4 nemodré body pod sebou (hvězdičky nevadí)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = ((y + y0) * W + x + X[n]) * 4
        const o = (y * w + x) * 4
        let [r, g, b] = [d[i], d[i + 1], d[i + 2]]
        const lum = 0.3 * r + 0.59 * g + 0.11 * b
        // rozsvícené sklo: žluté a světlé → tmavě modré
        const px = x + X[n]
        const glass = r > 150 && g > 100 && y + y0 >= 540 && y + y0 <= 628 && px >= WIN[n] && px <= WIN[n] + 97
        if (!(y + y0 < 520 && lum < 62 && b > r * 1.7)) inSky[x] = Math.max(0, inSky[x] - 1)
        else if (inSky[x]) inSky[x] = 4
        const k = glass ? 0.2 : 0.5
        r = lum * k * 0.62 + r * 0.1
        g = lum * k * 0.72 + g * 0.1
        b = lum * k * 1.15 + b * 0.16
        out[o] = Math.min(255, r)
        out[o + 1] = Math.min(255, g)
        out[o + 2] = Math.min(255, b)
        // dole plynule do sněhu, obloha nad střechou zůstane původní
        const bottom = Math.min(1, (h - y) / 16)
        out[o + 3] = inSky[x] ? 0 : Math.round(255 * bottom)
      }
    await save(out, w, h, `${DIR}/domky/tma-${n}.webp`)
  }
  // sníh před domky: jeden pruh přes celou šířku, zesvětlí se, jak se domky rozsvěcejí
  const s0 = 700
  const s1 = 850
  const snow = Buffer.alloc(W * (s1 - s0) * 4)
  for (let y = 0; y < s1 - s0; y++)
    for (let x = 0; x < W; x++) {
      const i = ((y + s0) * W + x) * 4
      const o = (y * W + x) * 4
      const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]
      snow[o] = lum * 0.31 + d[i] * 0.1
      snow[o + 1] = lum * 0.36 + d[i + 1] * 0.1
      snow[o + 2] = lum * 0.57 + d[i + 2] * 0.16
      snow[o + 3] = Math.round(255 * Math.min(1, y / 16, (s1 - s0 - y) / 125))
    }
  await save(snow, W, s1 - s0, `${DIR}/domky/snih.webp`, 82)
  console.log('domky', H)
}

// ---------- siluety drahokamů ----------
for (const id of ['kolo', 'ctverec', 'trojuhelnik', 'hvezda', 'srdce', 'sestiuhelnik', 'kapka', 'kosoctverec']) {
  const { d, W, H } = await raw(`${DIR}/koruny/${id}.webp`)
  for (let i = 0; i < W * H; i++) {
    d[i * 4] = 74
    d[i * 4 + 1] = 38
    d[i * 4 + 2] = 8
  }
  await save(d, W, H, `${DIR}/koruny/stin-${id}.webp`)
}

// ---------- křída ----------
{
  const S = 256
  const out = Buffer.alloc(S * S * 4)
  for (let i = 0; i < S * S; i++) {
    const v = Math.random()
    out[i * 4 + 3] = v < 0.16 ? 40 : v < 0.4 ? 170 : 255
  }
  await sharp(out, { raw: { width: S, height: S, channels: 4 } }).blur(0.6).webp({ quality: 90 }).toFile(`${DIR}/krida.webp`)
}

// ---------- drahokamy v pěti barvách (barevné řady v korunách) ----------
{
  const PAL = {
    cervena: [[84, 4, 16], [216, 28, 44], [255, 212, 206]],
    modra: [[6, 24, 104], [30, 92, 226], [208, 228, 255]],
    zelena: [[4, 62, 16], [30, 168, 58], [214, 255, 208]],
    zluta: [[140, 82, 0], [255, 202, 30], [255, 252, 214]],
    fialova: [[50, 10, 90], [146, 54, 212], [238, 214, 255]],
  }
  fs.mkdirSync(`${DIR}/koruny/barvy`, { recursive: true })
  for (const id of ['kolo', 'ctverec', 'kapka', 'sestiuhelnik', 'srdce']) {
    const { d, W, H } = await raw(`${DIR}/koruny/${id}.webp`)
    const lum = new Float32Array(W * H)
    const seen = []
    for (let i = 0; i < W * H; i++) {
      lum[i] = 0.35 * d[i * 4] + 0.45 * d[i * 4 + 1] + 0.2 * d[i * 4 + 2]
      if (d[i * 4 + 3] > 200) seen.push(lum[i])
    }
    seen.sort((a, b) => a - b)
    const lo = seen[Math.floor(seen.length * 0.02)]
    const mid = seen[Math.floor(seen.length * 0.5)]
    const hi = seen[Math.floor(seen.length * 0.985)]
    for (const [name, [a, b, c]] of Object.entries(PAL)) {
      const out = Buffer.from(d)
      for (let i = 0; i < W * H; i++) {
        const l = lum[i]
        const [p, q, t] = l < mid ? [a, b, (l - lo) / (mid - lo)] : [b, c, (l - mid) / (hi - mid)]
        const u = Math.max(0, Math.min(1, t))
        for (let ch = 0; ch < 3; ch++) out[i * 4 + ch] = p[ch] + (q[ch] - p[ch]) * u
      }
      await sharp(out, { raw: { width: W, height: H, channels: 4 } }).resize({ height: 150, withoutEnlargement: true }).webp({ quality: 88 }).toFile(`${DIR}/koruny/barvy/${id}-${name}.webp`)
    }
  }
}
