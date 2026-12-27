import { audio, inst, type Song } from './engine'

// Klavír pro Tři krále. Přehrává hotové tóny z /public/audio/klavir/<midi>.mp3: uložený je každý
// třetí půltón, zbytek se dopočítá rychlostí přehrávání. Tóny dělá scripts/klavir.mjs a dají se
// nahradit nahrávkou skutečného klavíru pod stejnými názvy. V prohlížeči se nic nepočítá.

/** Uložené tóny (MIDI čísla 40, 43, … 88). */
const SAMPLES = Array.from({ length: 17 }, (_, i) => 40 + i * 3)

const buffers = new Map<number, AudioBuffer>()
let loading = false
export function loadPiano() {
  if (loading) return
  loading = true
  for (const m of SAMPLES)
    fetch(`/audio/klavir/${m}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('chybí'))))
      .then((b) => audio().decodeAudioData(b))
      .then((b) => buffers.set(m, b))
      .catch(() => {})
}

inst.piano = (dest, t, freq, dur, vel) => {
  const c = audio()
  const midi = Math.round(69 + 12 * Math.log2(freq / 440))
  let base = 0
  let buf: AudioBuffer | undefined
  for (const m of buffers.keys()) if (!buf || Math.abs(m - midi) < Math.abs(base - midi)) [base, buf] = [m, buffers.get(m)]
  if (!buf) return // ještě se nenačetly
  const src = c.createBufferSource()
  src.buffer = buf
  src.playbackRate.value = Math.pow(2, (midi - base) / 12)
  // slabší úder = i temnější tón
  const f = c.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = Math.min(12000, 900 + freq * 2 + 6500 * Math.min(1, vel))
  const g = c.createGain()
  const off = t + Math.max(0.35, dur) + 0.12
  g.gain.setValueAtTime(0.42 * vel, t)
  g.gain.setTargetAtTime(0.0001, off, 0.28) // puštěná klávesa s trochou pedálu
  src.connect(f).connect(g).connect(dest)
  src.start(t)
  src.stop(off + 1.6)
}

/** Úprava skladby pro samotný klavír: bez bicích a držených smyčců, melodie v popředí. */
export function forPiano(song: Song): Song {
  const tracks = song.tracks.filter((t) => !['strings', 'hat', 'tom', 'snare', 'kick', 'pad'].includes(t.inst as string))
  return { ...song, tracks: tracks.map((t, i) => ({ ...t, inst: 'piano', vel: i === 0 ? 0.85 : 0.42 })) }
}
