import { repeat, seq, type NoteEvent, type Song } from './engine'

// ---------------------------------------------------------------
// 1) Dopis – E. Grieg: V jeskyni krále hor (volné dílo), pizzicato
// ---------------------------------------------------------------
const kingPhrase = 'B3 C#4 D4 E4 F#4 D4 F#4:2 | F4 C#4 F4:2 E4 C4 E4:2 | B3 C#4 D4 E4 F#4 D4 F#4 B4 | A4 F#4 D4 F#4 A4:4'
const kingBass = 'B2:2 F#2:2 B2:2 F#2:2 | C#3:2 F2:2 C3:2 E2:2 | B2:2 F#2:2 B2:2 F#2:2 | D3:2 A2:2 F#2:2 A2:2'
const kingOrder = [0, 0, 7, 0]
export const mountainKing: Song = {
  bpm: 88,
  stepsPerBeat: 2,
  length: 128,
  tracks: [
    { inst: 'pizz', events: kingOrder.flatMap((tr, i) => seq(kingPhrase, { start: i * 32, transpose: tr })) },
    { inst: 'bassoon', vel: 0.8, events: kingOrder.flatMap((tr, i) => seq(kingBass, { start: i * 32, transpose: tr })) },
    { inst: 'tom', vel: 0.5, events: repeat(seq('A1:2 - - A1:2 - -'), 8, 128) },
  ],
}

// ---------------------------------------------------------------
// 2) Tanec – veselá čertovská polka (vlastní melodie), a moll
// ---------------------------------------------------------------
const polkaA = 'E5 E5 A5 E5 | C5 E5 A4:2 | D5 D5 F5 D5 | B4 D5 G#4:2 | E5 E5 A5 E5 | C5 E5 A5 C6 | B5 A5 G#5 B5 | A5:2 E5 A4'
const polkaB = 'C5 B4 C5 D5 | E5:2 E5:2 | F5 E5 D5 C5 | B4:2 E4:2 | D5 C5 D5 E5 | F5:2 F5:2 | E5 D5 C5 B4 | A4:4'
const CH: Record<string, [string, string, string]> = {
  Am: ['A2', 'E2', 'A3+C4+E4'],
  Dm: ['D3', 'A2', 'A3+D4+F4'],
  E: ['E2', 'B2', 'G#3+B3+E4'],
}
function oompah(chords: string[], start: number) {
  const bass: NoteEvent[] = []
  const stab: NoteEvent[] = []
  chords.forEach((c, i) => {
    const [r, f, ch] = CH[c]
    bass.push(...seq(`${r} - ${f} -`, { start: start + i * 4 }))
    stab.push(...seq(`- ${ch} - ${ch}`, { start: start + i * 4 }))
  })
  return { bass, stab }
}
const harmA = ['Am', 'Am', 'Dm', 'E', 'Am', 'Am', 'E', 'Am']
const harmB = ['Am', 'Am', 'Dm', 'E', 'Dm', 'Dm', 'E', 'Am']
const op = [oompah(harmA, 0), oompah(harmA, 32), oompah(harmB, 64), oompah(harmB, 96)]
export const devilPolka: Song = {
  bpm: 138,
  stepsPerBeat: 2,
  length: 128,
  tracks: [
    {
      inst: 'accordion',
      events: [...seq(polkaA), ...seq(polkaA, { start: 32 }), ...seq(polkaB, { start: 64 }), ...seq(polkaB, { start: 96 })],
    },
    { inst: 'bass', events: op.flatMap((o) => o.bass) },
    { inst: 'chord', events: op.flatMap((o) => o.stab) },
    { inst: 'kick', vel: 0.8, events: repeat(seq('C2 - C2 -'), 4, 128) },
    { inst: 'hat', events: repeat(seq('- C6 - C6!'), 4, 128) },
    { inst: 'snare', vel: 0.6, events: repeat(seq('- - - - - - - C3'), 8, 128) },
  ],
}

// ---------------------------------------------------------------
// 3) Oheň – bubny a temný bordun, zrychluje se s ohněm
// ---------------------------------------------------------------
export const fireDrums: Song = {
  bpm: 84,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'tom', events: repeat(seq('D2! - D2 - A1 - D2 D2'), 8, 32) },
    { inst: 'tom', vel: 0.5, events: repeat(seq('- - - A2 - - - A2'), 8, 32) },
    { inst: 'pad', events: seq('D3+A3:16 C3+G3:8 A2+E3:8') },
    { inst: 'pad', vel: 0.6, events: seq('D2:16 C2:8 A1:8') },
  ],
}

// ---------------------------------------------------------------
// 4) Kotlík – kouzelný valčík (zvonky), tempo podle míchání
// ---------------------------------------------------------------
const waltz =
  'E4 G4 B4 E5 B4 G4 | C4 E4 G4 C5 G4 E4 | A3 C4 E4 A4 E4 C4 | B3 D#4 F#4 B4 F#4 D#4 | ' +
  'E4 G4 B4 E5 G5 E5 | C5 E5 G5 C6 G5 E5 | A4 C5 E5 F#5 E5 C5 | B4 D#5 F#5 B5:3'
export const magicWaltz: Song = {
  bpm: 96,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'bell', events: seq(waltz) },
    { inst: 'bass', vel: 0.8, events: seq('E2:2 B2+E3 - B2+E3 - | C2:2 G2+C3 - G2+C3 - | A1:2 E2+A2 - E2+A2 - | B1:2 F#2+B2 - F#2+B2 - | E2:2 B2+E3 - B2+E3 - | C2:2 G2+C3 - G2+C3 - | A1:2 E2+A2 - E2+A2 - | B1:2 F#2+B2 - F#2+B2 -') },
    { inst: 'pad', vel: 0.7, events: seq('E3+B3:12 A3+E4:6 B3+F#4:6 E3+B3:12 A3+E4:6 B3+D#4:6') },
  ],
}

// ---------------------------------------------------------------
// 5) Finále – polka v dur
// ---------------------------------------------------------------
export const finalePolka: Song = {
  ...devilPolka,
  bpm: 124,
  tracks: devilPolka.tracks.map((t) => ({
    ...t,
    events: t.events.map((e) => ({ ...e, midi: e.midi.map((m) => (isMinorThird(m) ? m + 1 : m)) })),
  })),
}
// v a moll → A dur: zvýšíme C na C# a F na F# (G# zůstává)
function isMinorThird(m: number) {
  const pc = m % 12
  return pc === 0 || pc === 5
}

// ---------------------------------------------------------------
// Ambient – nerušivý podkres (dopis, čekání na start): táhlé akordy, občas zvonek
// ---------------------------------------------------------------
export const ambient: Song = {
  bpm: 60,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'pad', vel: 0.9, events: seq('D3+F3+A3:16 A#2+D3+F3:16 G2+A#2+D3:16 A2+C#3+E3:16') },
    { inst: 'pad', vel: 0.7, events: seq('D2:16 A#1:16 G1:16 A1:16') },
    { inst: 'bell', vel: 0.35, events: seq('- - - - A5:4 - - - - - - - - D6:4 - - - - - - - - - - F5:4 - - - - - - - - - - - - - - - - - - E5:4 - - - - - - - - - - - - - - -') },
  ],
}

// ---------------------------------------------------------------
// Vánoční podkres – klidné durové akordy C–Am–F–G a zvonkohra (místo čertovského ambientu)
// ---------------------------------------------------------------
export const xmasAmbient: Song = {
  bpm: 66,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'warm', vel: 0.8, events: seq('C4+E4+G4:16 A3+C4+E4:16 F3+A3+C4:16 G3+B3+D4:16') },
    { inst: 'warm', vel: 0.6, events: seq('C3:16 A2:16 F2:16 G2:16') },
    {
      inst: 'bell',
      vel: 0.4,
      events: seq('E5:2 G5:2 C6:4 - - - - - - - - A5:2 C6:2 E6:4 - - - - - - - - F5:2 A5:2 C6:4 - - - - - - - - G5:2 B5:2 D6:4 - - - - C6:4 - - - -'),
    },
  ],
}

// ---------------------------------------------------------------
// Podkresy pro místa, kam doletí střevíček (Vánoční zvyky)
// ---------------------------------------------------------------
/** Vesmír (UFO, Měsíc, roboti): táhlé lydické akordy a třpytivé arpeggio. */
export const spaceSong: Song = {
  bpm: 72,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'pad', vel: 0.9, events: seq('C3+G3+B3+E4:16 D3+A3+C4+F#4:16') },
    { inst: 'bell', vel: 0.5, events: seq('C6 G5 E6 B5 G6 E6 B5 G5 C6 G5 E6 B5 G6 E6 D6 B5 D6 A5 F#6 C6 A6 F#6 C6 A5 D6 A5 F#6 C6 E6 D6 C6 A5') },
    { inst: 'warm', vel: 0.5, events: seq('C2:16 D2:16') },
  ],
}
/** Moře (podmořské království): houpavé akordy a vlnky drnkání. */
export const seaSong: Song = {
  bpm: 66,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'warm', vel: 0.8, events: seq('D3+A3+F4:12 A#2+F3+D4:12 F3+C4+A4:12 C3+G3+E4:12') },
    { inst: 'pluck', vel: 0.45, events: seq('D4 F4 A4 D5 A4 F4 D4 F4 A4 D5 A4 F4 A#3 D4 F4 A#4 F4 D4 A#3 D4 F4 A#4 F4 D4 F4 A4 C5 F5 C5 A4 F4 A4 C5 F5 C5 A4 C4 E4 G4 C5 G4 E4 C4 E4 G4 C5 G4 E4') },
    { inst: 'bell', vel: 0.3, events: seq('- - - - - - A5:6 - - - - - - - - - - - - F5:6 - - - - - - - - - - - - C6:6 - - - - - - - - - - - - G5:6') },
  ],
}
/** Poušť (pyramidy): orientální stupnice, drnkání a bubínky. */
export const desertSong: Song = {
  bpm: 100,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'pluck', vel: 0.7, events: seq('D5 - C5 Bb4 A4:2 G4 F#4 | G4:2 A4:2 Bb4 A4 G4 F#4 | Eb4:2 F#4 G4 A4:2 G4 F#4 | Eb4 D4 Eb4 F#4 D4:4') },
    { inst: 'tom', vel: 0.8, events: repeat(seq('D2! - - D2 - - D2 - '), 8, 32) },
    { inst: 'hat', vel: 0.4, events: repeat(seq('- A5 - A5 - A5 A5 A5'), 8, 32) },
    { inst: 'pad', vel: 0.5, events: seq('D2+A2:32') },
  ],
}
/** Džungle (opičky): marimbové drnkání a bubny. */
export const jungleSong: Song = {
  bpm: 112,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'pluck', vel: 0.75, events: seq('C5 E5 G5 E5 A5 G5 E5 D5 | C5 E5 G5 A5 G5 E5 D5:2 | F5 A5 C6 A5 G5 E5 D5 C5 | D5 E5 G5 E5 C5:4') },
    { inst: 'tom', vel: 0.9, events: repeat(seq('C2! - G2 C2 - G2 C2 -'), 8, 32) },
    { inst: 'clap', vel: 0.5, events: repeat(seq('- - - - C4 - - -'), 8, 32) },
    { inst: 'bass', vel: 0.7, events: seq('C2:2 G2:2 C2:2 G2:2 | C2:2 G2:2 A2:2 G2:2 | F2:2 C3:2 F2:2 C3:2 | G2:2 D3:2 C2:4') },
  ],
}
