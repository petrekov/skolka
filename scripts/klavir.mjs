// Klavírní tóny pro Tři krále: fyzikálně laděný výpočet (tři struny na tón, tuhost struny,
// dvojí doznívání, ťuk kladívka, ozvučná deska) → public/audio/klavir/<midi>.mp3.
// Soubory se dají nahradit nahrávkou skutečného klavíru se stejnými názvy.
// Spuštění: node scripts/klavir.mjs   (potřebuje ffmpeg v PATH nebo v proměnné FFMPEG)
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'

const OUT = 'public/audio/klavir'
const FF = process.env.FFMPEG || 'ffmpeg'
const SR = 44100
fs.mkdirSync(OUT, { recursive: true })

let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1

/** Ozvučná deska: hustý shluk rychle tlumených rezonancí. */
const body = new Float32Array(Math.floor(SR * 0.22))
for (let k = 0; k < 90; k++) {
  const f = 70 * Math.pow(60, k / 90) * (1 + rnd() * 0.03)
  const dec = 16 + f / 60
  const a = (rnd() * 0.9) / (1 + f / 900)
  const ph = rnd() * Math.PI
  for (let i = 0; i < body.length; i++) body[i] += a * Math.exp((-dec * i) / SR) * Math.sin((2 * Math.PI * f * i) / SR + ph)
}

function note(midi) {
  const f0 = 440 * Math.pow(2, (midi - 69) / 12)
  const len = Math.max(2, 6 - (midi - 40) * 0.08)
  const n = Math.floor(SR * len)
  const d = new Float32Array(n)
  const B = 0.00022 * Math.pow(2, (midi - 45) / 11)
  const reg = (midi - 40) / 48 // 0 hluboké … 1 vysoké
  for (let h = 1; h <= 32; h++) {
    const f = f0 * h * Math.sqrt(1 + B * h * h)
    if (f > 11000) break
    const strike = Math.abs(Math.sin(Math.PI * h * 0.121)) + 0.05
    const hammer = Math.exp(-f / (1150 + 900 * reg)) + 0.02 * Math.exp(-f / 4000)
    const amp = (strike * hammer * (1 + rnd() * 0.25)) / Math.pow(h, 0.35)
    const loss = 0.18 + 0.3 * reg + Math.pow(f / 1500, 1.15) * 0.4
    for (let s = 0; s < 3; s++) {
      const cents = [-0.7, 0.15, 0.85][s] * (0.6 + 0.5 * reg)
      const w = (2 * Math.PI * f * Math.pow(2, cents / 1200)) / SR
      const ph = rnd() * 0.5
      const kf = Math.exp(-(loss * 3.6 + 1) / SR)
      const ks = Math.exp(-loss / SR)
      let ef = 0.6 * amp
      let es = 0.4 * amp * (1 + rnd() * 0.4)
      for (let i = 0; i < n; i++) {
        d[i] += Math.sin(w * i + ph) * (ef + es)
        ef *= kf
        es *= ks
      }
    }
  }
  let peak = 0
  for (const x of d) peak = Math.max(peak, Math.abs(x))
  // kladívko a klapka
  let lp = 0
  for (let i = 0; i < SR * 0.05; i++) {
    lp += (rnd() - lp) * 0.09
    d[i] += lp * peak * 0.5 * Math.exp((-i / SR) * 90)
  }
  // deska: tón projde krátkou rezonancí (jen prvních 0,5 s, dál už není slyšet)
  const wet = new Float32Array(n)
  const m = Math.min(n, Math.floor(SR * 0.5))
  for (let j = 0; j < body.length; j += 3) {
    const b = body[j]
    for (let i = j; i < m; i++) wet[i] += d[i - j] * b
  }
  let wp = 1e-9
  for (const x of wet) wp = Math.max(wp, Math.abs(x))
  for (let i = 0; i < n; i++) {
    const fadeW = i < m ? Math.min(1, (m - i) / (SR * 0.2)) : 0
    d[i] += (wet[i] / wp) * peak * 0.16 * fadeW
  }
  peak = 0
  const att = 40 + 90 * (1 - reg)
  for (let i = 0; i < n; i++) {
    d[i] *= Math.min(1, i / att) * Math.min(1, (n - i) / (SR * 0.5))
    peak = Math.max(peak, Math.abs(d[i]))
  }
  const pcm = Buffer.alloc(n * 2)
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.round((d[i] / peak) * 0.89 * 32767), i * 2)
  const r = spawnSync(FF, ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', '-', '-b:a', '64k', `${OUT}/${midi}.mp3`], { input: pcm })
  if (r.status !== 0) throw new Error(String(r.stderr || r.error))
}
for (let m = 40; m <= 88; m += 3) note(m)
console.log(fs.readdirSync(OUT).length, 'tónů')
