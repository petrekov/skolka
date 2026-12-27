// Klavír pro Tři krále: z nahrávek Salamander Grand Piano (Alexander Holm, CC BY 3.0) udělá
// krátké vyrovnané tóny public/audio/klavir/<midi>.mp3 – mono, bez ticha na začátku, dozvuk do 6 s.
// Nahrávky (Ds2.mp3 … Ds6.mp3) jsou z https://tonejs.github.io/audio/salamander/
// Spuštění: node scripts/klavir.mjs <složka s nahrávkami>   (potřebuje ffmpeg)
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'

const SRC = process.argv[2]
const OUT = 'public/audio/klavir'
const SR = 44100
const NAMES = ['Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'Ds6']
const ff = (args, input) => {
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', ...args], { input, maxBuffer: 1 << 28 })
  if (r.status !== 0) throw new Error(String(r.stderr || r.error))
  return r.stdout
}
fs.mkdirSync(OUT, { recursive: true })
NAMES.forEach((name, i) => {
  const midi = 39 + i * 3
  const raw = ff(['-i', `${SRC}/${name}.mp3`, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'])
  const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  let peak = 0
  for (const v of x) peak = Math.max(peak, Math.abs(v))
  let on = 0
  while (Math.abs(x[on]) < peak * 0.03) on++
  on = Math.max(0, on - 60)
  const n = Math.min(x.length - on, SR * 6)
  let e = 0
  const m = Math.min(n, SR * 0.4)
  for (let k = 0; k < m; k++) e += x[on + k] ** 2
  // stejná hlasitost všech tónů, ale nikdy přes maximum
  const gain = Math.min(0.17 / Math.sqrt(e / m), 0.92 / peak)
  const out = Buffer.alloc(n * 2)
  for (let k = 0; k < n; k++) {
    const fade = Math.min(1, k / 40, (n - k) / (SR * 1.5))
    out.writeInt16LE(Math.round(x[on + k] * gain * fade * 32767), k * 2)
  }
  ff(['-y', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', '-', '-b:a', '80k', `${OUT}/${midi}.mp3`], out)
  console.log(midi, name, 'začátek', on, 'zesílení', gain.toFixed(2), 'špička', (peak * gain).toFixed(2))
})
