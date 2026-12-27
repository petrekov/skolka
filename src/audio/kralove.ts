import { audio, env, inst, midiToFreq, noiseHit, noteToMidi, osc, repeat, seq, sfxOut, type NoteEvent, type Song } from './engine'
import { arp, countSong, pads, waltzBass } from './places'
import { forPiano } from './piano'

// Hudba a zvuky pro Tři krále. Všechno hraje klavír (piano.ts). Všechny skladby jsou vlastní, jen koleda „My tři králové“
// je lidová (noty podle zpěvníku Zpívání u jesliček). Cestou zní orientální stupnice
// (D Es Fis G A B C), doma v Čechách obyčejné dur.

const A8 = [0, 1, 2, 3, 2, 1, 2, 1]

/** Úvod s počítáním dětí. */
export const countPiano: Song = forPiano(countSong)
/** Vyprávění: klidné rozklady, které neruší čtení. */
export const storySong: Song = forPiano({
  bpm: 63,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'piano', events: seq('A4:4 D5:4 | C5:3 Bb4 A4:4 | G4:4 Bb4:4 | A4:8 | F4:4 A4:4 | D5:3 C5 Bb4:4 | A4:2 G4:2 E4:4 | D4:8') },
    { inst: 'piano', events: arp(['D3+A3+D4+F4', 'F2+C3+F3+A3', 'G2+D3+G3+Bb3', 'D3+A3+D4+F4', 'D3+A3+D4+F4', 'Bb2+F3+Bb3+D4', 'A2+E3+A3+C#4', 'D3+A3+D4+F4'], A8) },
  ],
})
/** Tábor v noci: tichá ukolébavka. */
export const campSong: Song = forPiano({
  bpm: 66,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'flute', vel: 0.7, events: seq('A4:3 Bb4 A4:2 G4:2 | F#4:3 G4 A4:4 | D5:3 C5 Bb4:2 A4:2 | G4:2 F#4 Eb4 D4:4 | A4:3 Bb4 C5:2 D5:2 | Eb5:2 D5 C5 Bb4:4 | A4:2 G4 F#4 G4:2 Eb4:2 | D4:8') },
    { inst: 'harp', vel: 0.6, events: arp(['D3+A3+D4+F#4', 'D3+A3+D4+F#4', 'G2+D3+G3+Bb3', 'D3+A3+D4+F#4', 'D3+A3+D4+F#4', 'C3+G3+C4+Eb4', 'Eb3+G3+Bb3+Eb4', 'D3+A3+D4+F#4'], A8) },
    { inst: 'strings', vel: 0.4, events: pads(['D3+A3', 'D3+A3', 'G2+D3', 'D3+A3', 'D3+A3', 'C3+G3', 'Eb3+Bb3', 'D3+A3'], 8) },
  ],
})
/** Hledání hvězdy: třpytivé zvonky nad harfou. */
export const seekSong: Song = forPiano({
  bpm: 80,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'bell', vel: 0.4, events: seq('D6:2 A5:2 Bb5:4 | A5:2 G5 F#5 G5:4 | C6:2 Bb5 A5 Bb5:2 G5:2 | A5:8 | D6:2 A5:2 Bb5:4 | C6:2 Bb5 A5 G5:4 | F#5:2 G5 A5 Bb5 A5 G5 F#5 | D5:8') },
    { inst: 'harp', vel: 0.55, events: arp(['D3+A3+D4', 'G2+D3+Bb3', 'C3+G3+Eb4', 'D3+A3+F#4', 'D3+A3+D4', 'C3+G3+Eb4', 'Eb3+Bb3+G4', 'D3+A3+F#4'], [0, 1, 2, 1, 3, 2, 1, 2]) },
    { inst: 'strings', vel: 0.35, events: pads(['D3+A3', 'G2+D3', 'C3+G3', 'D3+A3', 'D3+A3', 'C3+G3', 'Eb3+Bb3', 'D3+A3'], 8) },
  ],
})
/** Karavana: houpavý krok velbloudů. */
export const caravanSong: Song = forPiano({
  bpm: 96,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'pluck', vel: 0.85, events: seq('D4:2 F#4 G4 A4:2 Bb4 A4 | G4:2 F#4 G4 A4:4 | Bb4:2 A4 G4 F#4:2 Eb4 F#4 | G4 F#4 Eb4 F#4 D4:4 | A4:2 Bb4 C5 D5:2 C5 Bb4 | A4:2 G4 A4 Bb4:4 | A4 Bb4 A4 G4 F#4 G4 F#4 Eb4 | D4:4 - - - -') },
    { inst: 'bass', vel: 0.8, events: repeat(seq('D2:3 A2 D2:2 A2:2 | D2:3 A2 D2:2 A2:2 | G2:3 D2 G2:2 D2:2 | D2:3 A2 D2:2 A2:2'), 32, 64) },
    { inst: 'tom', vel: 0.55, events: repeat(seq('D2 - - A2 D2 - A2 -'), 8, 64) },
    { inst: 'hat', vel: 0.3, events: repeat(seq('- - C6 - - - C6 C6'), 8, 64) },
  ],
})
/** Kolem hlídačů: po špičkách (pizzicato a fagot). */
export const sneakSong: Song = forPiano({
  bpm: 104,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'pizz', events: seq('D4 - F#4 - G4 - A4 - | Bb4 A4 G4 F#4 G4:2 - - | A4 - C5 - Bb4 - A4 - | G4 F#4 Eb4 F#4 D4:2 - -') },
    { inst: 'bassoon', vel: 0.7, events: seq('D3 - - - A2 - - - | G2 - - - D3 - - - | F#2 - - - G2 - - - | A2 - Bb2 - D3 - - -') },
    { inst: 'marimba', vel: 0.3, events: repeat(seq('- - D6 - - - A5 -'), 8, 32) },
  ],
})
/** Dary a koruny: vznešená, ale hravá melodie ve stanu. */
export const treasureSong: Song = forPiano({
  bpm: 88,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'harp', vel: 0.8, events: seq('A4 D5 F#5 A5 G5 F#5 E5 D5 | B4 D5 G5 B5 A5:4 | C#5 E5 A5 G5 F#5 E5 D5 C#5 | D5:2 F#5:2 A5:4 | B5 A5 G5 F#5 E5 G5 B5 G5 | F#5 A5 D6 A5 F#5:4 | G5 F#5 E5 D5 C#5 E5 A5 G5 | F#5:2 E5:2 D5:4') },
    { inst: 'pluck', vel: 0.6, events: seq('D3:2 A3:2 D3:2 A3:2 | G2:2 D3:2 D3:2 A3:2 | A2:2 E3:2 A2:2 E3:2 | D3:2 A3:2 D3:2 A3:2 | G2:2 D3:2 E3:2 B3:2 | D3:2 A3:2 D3:2 A3:2 | G2:2 D3:2 A2:2 E3:2 | A2:2 A2:2 D3:4') },
    { inst: 'strings', vel: 0.35, events: pads(['D3+A3', 'G2+D3', 'A2+E3', 'D3+A3', 'E3+B3', 'D3+A3', 'A2+E3', 'D3+A3'], 8) },
  ],
})
/** Betlém: tichá ukolébavka na tři doby. */
export const stableSong: Song = forPiano({
  bpm: 72,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'flute', vel: 0.75, events: seq('C5:4 A4:2 | F4:4 A4:2 | Bb4:3 A4 G4:2 | A4:6 | D5:4 C5:2 | A4:4 F4:2 | G4:3 A4 G4:2 | F4:6') },
    {
      inst: 'harp',
      vel: 0.55,
      events: waltzBass([
        ['F2', 'A3+C4'],
        ['D3', 'A3+D4'],
        ['G2', 'Bb3+D4'],
        ['F2', 'A3+C4'],
        ['Bb2', 'F3+Bb3'],
        ['D3', 'A3+D4'],
        ['C3', 'G3+Bb3'],
        ['F2', 'A3+C4'],
      ]),
    },
    { inst: 'strings', vel: 0.4, events: pads(['F2+C3', 'D3+A3', 'G2+D3', 'F2+C3', 'Bb2+F3', 'D3+A3', 'C3+G3', 'F2+C3'], 6) },
    { inst: 'bell', vel: 0.2, events: repeat(seq('- - - - C6 - - - - - A5 -'), 12, 48) },
  ],
})
/** Doma: svěcená křída a koláč – veselý venkovský valčík. */
export const homeSong: Song = forPiano({
  bpm: 116,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'marimba', vel: 0.8, events: seq('G4:2 B4 D5 G5:2 | F#5 E5 D5:4 | E5:2 C5 E5 G5:2 | D5:6 | G5:2 F#5 E5 D5:2 | C5 E5 A4:4 | B4 D5 C5 B4 A4 F#4 | G4:6') },
    {
      inst: 'pluck',
      vel: 0.5,
      events: waltzBass([
        ['G2', 'B3+D4'],
        ['D3', 'A3+D4'],
        ['C3', 'G3+C4'],
        ['G2', 'B3+D4'],
        ['E3', 'G3+B3'],
        ['A2', 'A3+C4'],
        ['D3', 'F#3+C4'],
        ['G2', 'B3+D4'],
      ]),
    },
    { inst: 'hat', vel: 0.22, events: repeat(seq('- - C6 - C6 -'), 6, 48) },
  ],
})
/** Zasněžená vesnice před koledou: jen zvonkohra v dálce. */
export const villageSong: Song = forPiano({
  bpm: 60,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'bell', vel: 0.25, events: seq('- - D6:2 B5:4 | - - A5:2 G5:4 | - - B5:2 A5:4 | - - G5:2 D5:4') },
    { inst: 'strings', vel: 0.35, events: pads(['G2+D3', 'C3+G3', 'D3+A3', 'G2+D3'], 8) },
  ],
})

// ---------- koleda My tři králové (lidová, 3/4, G dur, předtaktí) ----------
/** Slova po půlslokách – každý z šesti domků dostane jednu. */
export const CAROL_LINES = [
  'My tři králové jdeme k vám,',
  'štěstí, zdraví vinšujem vám.',
  'Štěstí, zdraví, dlouhá léta,',
  'my jsme k vám přišli zdaleka.',
  'Zdaleka je cesta naše,',
  'do Betléma mysl naše.',
]
export const CAROL_BPM = 126
const CAROL_A = 'D4:2 | G4:4 G4:2 | G4:4 B4:2 | A4:4 A4:2 | B4:5'
const CAROL_B = 'G4:2 F#4:2 E4:2 | A4:4 A4:2 | D4:2 E4:2 F#4:2 | G4:4'
// akordy: G G D G | Emi Ami D G (první půlka má navíc dvě doby na nádech před druhou)
const CAROL_CH: [string, string][] = [
  ['G2', 'B3+D4'],
  ['G2', 'B3+D4'],
  ['D3', 'A3+C4'],
  ['G2', 'B3+D4'],
  ['E3', 'G3+B3'],
  ['A2', 'A3+C4'],
  ['D3', 'A3+C4'],
  ['G2', 'B3+D4'],
]
export const CAROL_INTRO = 12 // předehra: 2 takty (v krocích)
export const CAROL_VERSE = 48 // sloka: 8 taktů

const carolMelody = (start: number, transpose = 0): NoteEvent[] => [...seq(CAROL_A, { start: start - 2, transpose }), ...seq(CAROL_B, { start: start + 24, transpose })]
const VERSES = 3
const verseStart = (v: number) => CAROL_INTRO + v * CAROL_VERSE
const each = <T,>(f: (v: number) => T[]) => Array.from({ length: VERSES }, (_, v) => f(v)).flat()
const shift = (ev: NoteEvent[], by: number) => ev.map((e) => ({ ...e, step: e.step + by }))

/** Celá koleda se třemi slokami, po dohrání začne znovu. */
export const carolSong: Song = forPiano({
  bpm: CAROL_BPM,
  stepsPerBeat: 2,
  length: CAROL_INTRO + VERSES * CAROL_VERSE,
  tracks: [
    { inst: 'flute', vel: 1.1, events: each((v) => carolMelody(verseStart(v), 12)) },
    { inst: 'harp', vel: 0.75, events: [...waltzBass([['G2', 'B3+D4'], ['D3', 'A3+C4']]), ...each((v) => shift(waltzBass(CAROL_CH), verseStart(v)))] },
    { inst: 'strings', vel: 0.4, events: each((v) => shift(pads(['G2+D3', 'G2+D3', 'D3+A3', 'G2+D3', 'E3+B3', 'A2+E3', 'D3+A3', 'G2+D3'], 6), verseStart(v))) },
    { inst: 'hat', vel: 0.25, events: repeat(seq('- - C6 - C6 -'), 6, CAROL_INTRO + VERSES * CAROL_VERSE) },
  ],
})
const CAROL_STEP = 60 / CAROL_BPM / 2

/** Který řádek koledy (0–5) se právě zpívá, podle času od začátku skladby; -1 = předehra. */
export function carolLineAt(sec: number): number {
  const s = (sec / CAROL_STEP) % carolSong.length
  // předtaktí patří už k další sloce
  const k = Math.floor((s - CAROL_INTRO + 2) / 24)
  return s < CAROL_INTRO - 2 ? -1 : k > 5 ? 5 : k
}

/** Zahraje jednu půlsloku na klavír. Vrací délku v ms. */
export function playCarolLine(line: number): number {
  const second = line % 2 === 1
  const t = audio().currentTime + 0.05
  const melody = second ? seq(CAROL_B) : seq(CAROL_A)
  for (const e of melody)
    for (const m of e.midi) {
      const at = t + e.step * CAROL_STEP
      inst.piano(sfxOut(), at, midiToFreq(m + 12), e.dur * CAROL_STEP, 1)
    }
  const off = second ? 0 : 2
  for (const e of waltzBass(second ? CAROL_CH.slice(4) : CAROL_CH.slice(0, 4)))
    for (const m of e.midi) inst.piano(sfxOut(), t + (e.step + off) * CAROL_STEP, midiToFreq(m), 0.5, 0.45)
  return (off + 24) * CAROL_STEP * 1000
}

// ---------- zvuky ----------
const now = () => audio().currentTime

function glide(type: OscillatorType, pts: [number, number][], peak: number, filter: number, vib = 0, rate = 6) {
  const c = audio()
  const t = c.currentTime
  const len = pts[pts.length - 1][0]
  const o = osc(type, pts[0][1], t, t + len + 0.2)
  o.frequency.setValueAtTime(pts[0][1], t)
  for (const [dt, f] of pts.slice(1)) o.frequency.linearRampToValueAtTime(f, t + dt)
  if (vib) {
    const l = osc('sine', rate, t, t + len + 0.2)
    const lg = c.createGain()
    lg.gain.value = vib
    l.connect(lg).connect(o.frequency)
  }
  const f = c.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = filter
  f.Q.value = 2
  const g = c.createGain()
  env(g, t, Math.min(0.12, len * 0.2), peak, len * 0.4, 0.7, t + len * 0.7, len * 0.3)
  o.connect(f).connect(g).connect(sfxOut())
}

export const ksfx = {
  /** Tiché chrupnutí spícího krále. */
  snore() {
    glide('sawtooth', [[0, 70], [0.7, 95], [1.1, 78]], 0.09, 320, 7, 22)
  },
  /** Zívnutí a „jé!“ při probuzení. */
  wake() {
    glide('triangle', [[0, 220], [0.25, 420], [0.7, 260]], 0.14, 1400, 5)
  },
  /** Hlídač: „Ho ho!“ */
  guard() {
    glide('sawtooth', [[0, 150], [0.1, 190], [0.26, 130]], 0.2, 800)
    setTimeout(() => glide('sawtooth', [[0, 165], [0.1, 210], [0.34, 120]], 0.2, 800), 320)
  },
  /** Ťuk křídou a krátké škrábnutí po dřevě. */
  chalk() {
    const t = now()
    noiseHit(sfxOut(), t, 0.02, 0.5, 'bandpass', 1900, 2)
    for (let i = 0; i < 5; i++) noiseHit(sfxOut(), t + 0.04 + i * 0.045 + Math.random() * 0.015, 0.045, 0.16, 'bandpass', 3200 + Math.random() * 1200, 1.4)
  },
  sheep() {
    glide('sawtooth', [[0, 420], [0.15, 470], [0.8, 380]], 0.1, 1500, 34, 9)
  },
  donkey() {
    glide('sawtooth', [[0, 620], [0.28, 820]], 0.08, 1700)
    setTimeout(() => glide('sawtooth', [[0, 330], [0.4, 230]], 0.12, 1100), 330)
  },
  ox() {
    glide('sawtooth', [[0, 120], [0.35, 165], [1.2, 105]], 0.16, 520, 2)
  },
  lamb() {
    glide('sawtooth', [[0, 640], [0.12, 720], [0.5, 600]], 0.08, 2200, 42, 10)
  },
  /** Kroky velbloudů. */
  steps(n = 6) {
    const t = now()
    for (let i = 0; i < n; i++) inst.tom(sfxOut(), t + i * 0.22, i % 2 ? 96 : 82, 0.2, 0.3)
  },
  /** Slavnostní krátká fanfára. */
  fanfare() {
    const t = now()
    const n = (x: string) => midiToFreq(noteToMidi(x))
    ;[
      ['D5', 0, 0.12],
      ['D5', 0.14, 0.12],
      ['D5', 0.28, 0.12],
      ['F#5', 0.42, 0.3],
      ['D5', 0.74, 0.14],
      ['A5', 0.9, 0.9],
    ].forEach(([x, d, l]) => inst.brass(sfxOut(), t + (d as number), n(x as string), l as number, 1))
    ;['D4', 'F#4', 'A4'].forEach((x) => inst.brass(sfxOut(), t + 0.9, n(x), 0.9, 0.6))
  },
  /** Stoupající napětí před odhalením. */
  drum() {
    const t = now()
    for (let i = 0; i < 12; i++) inst.snare(sfxOut(), t + i * 0.06, 0, 0, 0.12 + i * 0.03)
  },
  /** Zvonek u dveří. */
  doorbell() {
    const t = now()
    inst.bell(sfxOut(), t, 1568, 0.7, 1)
    inst.bell(sfxOut(), t + 0.16, 1976, 0.9, 1)
  },
}
