import { ambience, audio, env, inst, noiseHit, noteToMidi, osc, repeat, seq, sfx, sfxOut, midiToFreq, type NoteEvent, type Song } from './engine'
import { desertSong, jungleSong, seaSong, spaceSong } from './songs'

// Hudba a zvuky prostředí pro Vánoční zvyky – vlastní melodie, žádná z dřívějších her.
// Každé místo, kam doletí střevíček, má svou skladbu a občasné zvuky (zařinčení na hradě,
// spokojené zabručení draka, rackové u pirátů…), nic strašidelného.

/** Rozložený akord: každý akord jeden takt, `pat` = pořadí tónů (vyšší index = o oktávu výš). */
export function arp(chords: string[], pat: number[], dur = 1): NoteEvent[] {
  const out: NoteEvent[] = []
  let step = 0
  for (const c of chords) {
    const notes = c.split('+').map(noteToMidi)
    for (const i of pat) {
      out.push({ step, midi: [notes[i % notes.length] + 12 * Math.floor(i / notes.length)], dur, vel: 1 })
      step += dur
    }
  }
  return out
}
/** Držené akordy, každý `len` kroků. */
export function pads(chords: string[], len: number): NoteEvent[] {
  return chords.map((c, i) => ({ step: i * len, midi: c.split('+').map(noteToMidi), dur: len, vel: 1 }))
}
/** Valčíkový doprovod: basa na první dobu, akord na druhou a třetí (takt = 6 kroků). */
export function waltzBass(bars: [string, string][]): NoteEvent[] {
  return bars.flatMap(([root, ch], i) => seq(`${root}:2 ${ch}:2 ${ch}:2`, { start: i * 6 }))
}

const A8 = [0, 1, 2, 3, 2, 1, 2, 1]

// ---------- skladby míst ----------
/** Dračí hrad: středověká dórská melodie na flétnu a harfu. */
export const castleDragonSong: Song = {
  bpm: 92,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'flute', events: seq('D5:2 E5 F5 G5:2 F5 E5 | D5:3 C5 D5:4 | A4:2 C5 D5 E5:2 G5 F5 | E5:3 D5 C5:4 | D5:2 E5 F5 G5:2 A5 G5 | F5:2 E5 D5 C5:4 | D5 F5 E5 C5 D5:2 A4:2 | D5:8') },
    { inst: 'harp', vel: 0.7, events: arp(['D3+A3+D4+F4', 'C3+G3+C4+E4', 'D3+A3+D4+F4', 'A2+E3+A3+C4', 'D3+A3+D4+F4', 'F3+C4+F4+A4', 'C3+G3+C4+E4', 'D3+A3+D4+F4'], A8) },
    { inst: 'strings', vel: 0.6, events: pads(['D3+A3', 'C3+G3', 'D3+A3', 'A2+E3', 'D3+A3', 'F2+C3', 'C3+G3', 'D3+A3'], 8) },
    { inst: 'tom', vel: 0.45, events: repeat(seq('D2 - - - D2 - D2 -'), 8, 64) },
  ],
}
/** Země dinosaurů: hupsající marimba a bubny. */
export const dinoSong: Song = {
  bpm: 118,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'marimba', events: seq('C5 D5 E5 G5 A5 G5 E5 D5 | C5:2 G4:2 C5:4 | A4 C5 D5 E5 G5 E5 D5 C5 | D5:2 E5:2 D5:4') },
    { inst: 'marimba', vel: 0.9, events: seq('C3:2 G3:2 C3:2 G3:2 | A2:2 E3:2 A2:2 E3:2 | F2:2 C3:2 F2:2 C3:2 | G2:2 D3:2 G2:4') },
    { inst: 'tom', events: repeat(seq('C2! - - C2 - - C2 -'), 8, 32) },
    { inst: 'hat', vel: 0.4, events: repeat(seq('- C6 - C6'), 4, 32) },
  ],
}
/** Měsíc: zasněná celotónová harfa a zvonky. */
export const moonSong: Song = {
  bpm: 60,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'harp', vel: 0.65, events: arp(['C4+E4+G#4+D5', 'Bb3+D4+F#4+C5', 'C4+E4+G#4+D5', 'D4+F#4+A#4+E5'], [0, 1, 2, 3, 2, 1, 0, 1]) },
    { inst: 'bell', vel: 0.5, events: seq('- - E6:4 - - | - - D6:4 - - | - - C6:2 D6:2 E6:2 | G#6:8') },
    { inst: 'strings', vel: 0.7, events: pads(['C3+G#3', 'Bb2+F#3', 'C3+G#3', 'D3+A#3'], 8) },
  ],
}
/** Pirátská loď: námořnická píseň v 6/8 na harmoniku. */
export const pirateSong: Song = {
  bpm: 104,
  stepsPerBeat: 3,
  length: 48,
  tracks: [
    { inst: 'accordion', events: seq('A4 - D5 D5 - E5 | F5 - E5 D5 - A4 | Bb4 - C5 D5 - C5 | A4:6 | A4 - D5 D5 - E5 | F5 - G5 A5 - F5 | E5 - C5 D5 - E5 | D5:6') },
    { inst: 'bass', events: seq('D3:3 A2:3 | D3:3 A2:3 | Bb2:3 F2:3 | A2:3 E2:3 | D3:3 A2:3 | F2:3 C3:3 | C3:3 G2:3 | D3:3 A2:3') },
    {
      inst: 'chord',
      vel: 0.7,
      events: ['D4+F4+A4', 'D4+F4+A4', 'D4+F4+Bb4', 'C#4+E4+A4', 'D4+F4+A4', 'D4+F4+A4', 'C4+E4+G4', 'D4+F4+A4'].flatMap((c, i) => seq(`- ${c} - - ${c} -`, { start: i * 6 })),
    },
    { inst: 'clap', vel: 0.4, events: repeat(seq('- - - C4 - -'), 6, 48) },
  ],
}
/** Perníková chaloupka: valčík jako z hracího strojku. */
export const gingerSong: Song = {
  bpm: 100,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'bell', vel: 0.8, events: seq('C5:2 A4 C5 F5:2 | E5:2 D5 E5 C5:2 | Bb4:2 G4 Bb4 E5:2 | D5:2 C5 D5 A4:2 | C5:2 A4 C5 F5:2 | A5:2 G5 F5 E5:2 | D5 E5 F5 D5 C5 Bb4 | A4:4 - -') },
    {
      inst: 'harp',
      vel: 0.6,
      events: waltzBass([
        ['F2', 'A3+C4+F4'],
        ['C3', 'G3+C4+E4'],
        ['G2', 'G3+Bb3+D4'],
        ['C3', 'G3+C4+E4'],
        ['F2', 'A3+C4+F4'],
        ['F2', 'A3+C4+F4'],
        ['Bb2', 'Bb3+D4+F4'],
        ['F2', 'A3+C4+F4'],
      ]),
    },
  ],
}
/** Pohádkový zámek: dvorní menuet (flétna, harfa, smyčce). */
export const castleSong: Song = {
  bpm: 96,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'flute', events: seq('D5:2 G4 A4 B4 C5 | D5:2 G4:2 G4:2 | E5:2 C5 D5 E5 F#5 | G5:2 G4:2 G4:2 | C5:2 D5 C5 B4 A4 | B4:2 C5 B4 A4 G4 | F#4:2 G4 A4 B4 G4 | A4:6') },
    { inst: 'harp', vel: 0.6, events: arp(['G3+B3+D4', 'G3+B3+D4', 'C4+E4+G4', 'G3+B3+D4', 'C4+E4+G4', 'G3+B3+D4', 'D4+F#4+A4', 'D4+F#4+A4'], [0, 1, 2, 1, 2, 1]) },
    { inst: 'strings', vel: 0.5, events: pads(['G2+D3', 'G2+D3', 'C3+G3', 'G2+D3', 'C3+G3', 'G2+D3', 'D3+A3', 'D3+A3'], 6) },
  ],
}
/** Les z cukrové vaty: sladké zvonky a harfa. */
export const candyFlossSong: Song = {
  bpm: 84,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'bell', vel: 0.7, events: seq('E5 G#5 B5 G#5 F#5 A5 C#6 A5 | E5 G#5 B5 E6 D#6:4 | C#5 E5 A5 E5 B4 D#5 F#5 D#5 | E5 B4 G#4 B4 E5:4') },
    { inst: 'harp', vel: 0.6, events: arp(['E3+B3+E4+G#4', 'A3+C#4+E4+A4', 'A3+C#4+E4+F#4', 'B2+F#3+B3+D#4'], A8) },
    { inst: 'marimba', vel: 0.3, events: repeat(seq('E6 - - - - - B5 -'), 8, 32) },
  ],
}
/** Ledový palác: třpytivé zvonky nad smyčci. */
export const iceSong: Song = {
  bpm: 66,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'strings', vel: 0.9, events: pads(['E3+B3+G4', 'C3+G3+E4', 'A2+E3+C4', 'B2+F#3+D#4'], 8) },
    { inst: 'bell', vel: 0.45, events: arp(['E5+G5+B5+E6', 'C5+E5+G5+C6', 'A4+C5+E5+A5', 'B4+D#5+F#5+B5'], [0, 2, 1, 3, 2, 0, 3, 1]) },
    { inst: 'harp', vel: 0.6, events: seq('E2:8 C2:8 A1:8 B1:8') },
  ],
}
/** Bonbónová země: poskakující marimba. */
export const candySong: Song = {
  bpm: 128,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'marimba', events: seq('C5 C5 E5 G5 A5 G5 E5 - | F5 F5 A5 C6 B5 G5 - - | E5 E5 G5 C6 D6 C6 A5 G5 | F5 D5 B4 G4 C5:2 - -') },
    { inst: 'pluck', vel: 0.7, events: seq('C3 - G3 - C3 - G3 - | F3 - C3 - G3 - D3 - | C3 - G3 - A2 - E3 - | F3 - G3 - C3:2 - -') },
    { inst: 'clap', vel: 0.4, events: repeat(seq('- - C4 - - - C4 -'), 8, 32) },
    { inst: 'hat', vel: 0.25, events: repeat(seq('C6 C6'), 2, 32) },
  ],
}
/** Na hřbetě velryby: pomalé hluboké akordy, harfa a flétna. */
export const whaleSong: Song = {
  bpm: 56,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'strings', vel: 0.8, events: pads(['D3+A3+F4', 'Bb2+F3+D4', 'G2+D3+Bb3', 'A2+E3+C#4'], 8) },
    { inst: 'harp', vel: 0.6, events: arp(['D4+F4+A4+D5', 'Bb3+D4+F4+Bb4', 'G3+Bb3+D4+G4', 'A3+C#4+E4+A4'], [0, 1, 2, 3, 2, 1, 0, 1]) },
    { inst: 'flute', vel: 0.5, events: seq('- - - - A5:4 | - - - - F5:4 | - - - - G5:2 Bb5:2 | A5:8') },
  ],
}
/** Kouzelnická věž: tajemná, ale vlídná harfa a zvonky. */
export const wizardSong: Song = {
  bpm: 84,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'harp', vel: 0.7, events: arp(['A3+C4+E4+A4', 'D4+F4+A4+D5', 'B3+D4+F4+G#4', 'E3+G#3+B3+E4'], A8) },
    { inst: 'bell', vel: 0.55, events: seq('E5:2 C5 E5 A5:4 | F5:2 D5 F5 A5:4 | G#5:2 F5 D5 B4:4 | E5 G#5 B5 E6 B5:4') },
    { inst: 'strings', vel: 0.6, events: pads(['A2+E3', 'D3+A3', 'B2+F3', 'E2+B2'], 8) },
  ],
}
/** Rytířský turnaj: fanfáry a pochodový buben. */
export const tournamentSong: Song = {
  bpm: 112,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'brass', events: seq('C5 - C5 C5 G5:2 E5:2 | C5 - E5 G5 C6:4 | A5 - A5 A5 F5:2 A5:2 | G5 - E5 D5 C5:4') },
    { inst: 'brass', vel: 0.6, events: seq('C4:4 G3:4 | C4:4 E4:4 | F3:4 A3:4 | G3:4 C4:4') },
    { inst: 'snare', vel: 0.5, events: repeat(seq('C3 - C3 C3 C3 - C3 -'), 8, 32) },
    { inst: 'tom', vel: 0.8, events: repeat(seq('C2 - - - C2 - - -'), 8, 32) },
  ],
}
/** Vesnice skřítků: rozverná flétnová jiga v 6/8. */
export const elvesSong: Song = {
  bpm: 112,
  stepsPerBeat: 3,
  length: 48,
  tracks: [
    { inst: 'flute', events: seq('G5 B5 D6 G5 B5 D6 | C6 B5 A5 B5:3 | A5 F#5 D5 A5 F#5 D5 | G5 F#5 E5 D5:3 | G5 B5 D6 G5 B5 D6 | E6 D6 C6 B5:3 | A5 B5 C6 D6 C6 A5 | G5:6', { transpose: -12 }) },
    { inst: 'pluck', vel: 0.7, events: seq('G3:3 D3:3 | C3:3 G3:3 | D3:3 A3:3 | G3:3 D3:3 | G3:3 D3:3 | C3:3 E3:3 | D3:3 F#3:3 | G3:6') },
    { inst: 'hat', vel: 0.35, events: repeat(seq('C6 - - C6 - -'), 6, 48) },
  ],
}
/** Ohnivá sopka: bubny a marimba, ale vesele. */
export const volcanoSong: Song = {
  bpm: 96,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'tom', vel: 0.9, events: repeat(seq('E2! - E2 - B1 - E2 E2'), 8, 32) },
    { inst: 'tom', vel: 0.5, events: repeat(seq('- - - B2 - - - B2'), 8, 32) },
    { inst: 'marimba', vel: 0.9, events: seq('E4 - G4 A4 B4 - A4 G4 | E4 - G4 A4 B4:2 D5:2 | E5 - D5 B4 A4 - G4 A4 | B4:2 A4 G4 E4:4') },
    { inst: 'brass', vel: 0.5, events: seq('- - - - E4+B4:2 - - | - - - - D4+A4:2 - - | - - - - C4+G4:2 - - | - - - - B3+F#4:2 - -') },
    { inst: 'strings', vel: 0.6, events: seq('E2+B2:32') },
  ],
}
/** Ostrov jednorožců: harfová glissanda a flétna. */
export const unicornSong: Song = {
  bpm: 76,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'harp', vel: 0.6, events: arp(['G3+B3+D4+G4', 'E3+G3+B3+E4', 'C4+E4+G4+C5', 'D4+F#4+A4+D5'], [0, 1, 2, 3, 4, 5, 6, 7]) },
    { inst: 'flute', events: seq('D5:3 B4 G5:4 | E5:3 G5 B5:4 | C6:2 B5 A5 G5:2 E5:2 | F#5:4 D5:4') },
    { inst: 'bell', vel: 0.25, events: repeat(seq('- - - - - - - D7'), 8, 32) },
    { inst: 'strings', vel: 0.5, events: pads(['G2+D3', 'E2+B2', 'C3+G3', 'D3+A3'], 8) },
  ],
}
/** Město robotů: čipová hudba. */
export const robotSong: Song = {
  bpm: 128,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'lead', vel: 0.8, events: arp(['C4+Eb4+G4+C5', 'Ab3+C4+Eb4+Ab4', 'Bb3+D4+F4+Bb4', 'G3+B3+D4+G4'], [0, 1, 2, 3, 2, 1, 2, 3]) },
    { inst: 'lead', vel: 0.6, events: seq('G5:2 - Eb5 C5:2 G5 - | Ab5:2 - G5 Eb5:4 | F5:2 - D5 Bb4:2 F5 - | G5 F5 Eb5 D5 B4:4') },
    { inst: 'bass', events: seq('C2:2 C3 C2 C2:2 C3 C2 | Ab1:2 Ab2 Ab1 Ab1:2 Ab2 Ab1 | Bb1:2 Bb2 Bb1 Bb1:2 Bb2 Bb1 | G1:2 G2 G1 G1:2 G2 G1') },
    { inst: 'kick', vel: 0.7, events: repeat(seq('C2 - - - C2 - - -'), 8, 32) },
    { inst: 'hat', vel: 0.3, events: repeat(seq('- C6'), 2, 32) },
    { inst: 'clap', vel: 0.4, events: repeat(seq('- - - - C4 - - -'), 8, 32) },
  ],
}

// ---------- skladby dalších stanovišť ----------
/** Pouštění lodiček: rychlá, akční plavba (bubny, běhající basa, kytara s marimbou). */
const RIVER_CH = ['D', 'G', 'E', 'A', 'D', 'B', 'G', 'A']
const RIVER_ROOT: Record<string, [string, string]> = { D: ['D2', 'D3'], G: ['G1', 'G2'], E: ['E2', 'E3'], A: ['A1', 'A2'], B: ['B1', 'B2'] }
const RIVER_STAB: Record<string, string> = { D: 'D4+F#4+A4', G: 'D4+G4+B4', E: 'E4+G4+B4', A: 'C#4+E4+A4', B: 'D4+F#4+B4' }
const riverMelody =
  'D5 F#5 A5 F#5 B5 A5 F#5 E5 | D5 E5 F#5 A5 E5:2 - A4 | G5 F#5 E5 D5 E5 F#5 G5 A5 | F#5:2 E5 D5 E5:4 | ' +
  'D5 F#5 A5 F#5 B5 A5 F#5 E5 | D5 E5 F#5 A5 D6:2 - B5 | A5 G5 F#5 E5 D5 E5 F#5 G5 | A5:2 F#5 E5 D5:4'
export const riverSong: Song = {
  bpm: 140,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'pluck', events: seq(riverMelody) },
    { inst: 'marimba', vel: 0.45, events: seq(riverMelody, { transpose: 12 }) },
    { inst: 'bass', events: RIVER_CH.flatMap((c, i) => { const [lo, hi] = RIVER_ROOT[c]; return seq(`${lo} ${lo} ${hi} ${lo} ${lo} ${hi} ${lo} ${hi}`, { start: i * 8 }) }) },
    { inst: 'chord', vel: 0.55, events: RIVER_CH.flatMap((c, i) => seq(`- ${RIVER_STAB[c]} - ${RIVER_STAB[c]} - ${RIVER_STAB[c]} - ${RIVER_STAB[c]}`, { start: i * 8 })) },
    { inst: 'kick', vel: 0.75, events: repeat(seq('C2 - C2 - C2 - C2 -'), 8, 64) },
    { inst: 'snare', vel: 0.5, events: repeat(seq('- - C3 - - - C3 -'), 8, 64) },
    { inst: 'hat', vel: 0.3, events: repeat(seq('C6 C6'), 2, 64) },
  ],
}
/** Zlaté prasátko: veselá marimba, zatímco létají dárky a jídlo. */
export const pigSong: Song = {
  bpm: 132,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'marimba', events: seq('F5 A5 C6 A5 G5 Bb5 D6 Bb5 | A5 C6 F6 C6 G5:2 C5:2 | D5 F5 A5 F5 C5 E5 G5 E5 | F5 A5 G5 E5 F5:4') },
    { inst: 'pluck', vel: 0.7, events: seq('F2:2 C3:2 G2:2 C3:2 | F2:2 A2:2 C3:2 C2:2 | D3:2 A2:2 C3:2 G2:2 | C3:2 C2:2 F2:4') },
    { inst: 'hat', vel: 0.3, events: repeat(seq('- C6'), 2, 32) },
    { inst: 'kick', vel: 0.5, events: repeat(seq('C2 - - - C2 - - -'), 8, 32) },
  ],
}
/** Zjevení zlatého prasátka: slavnostní žestě, smyčce a zvonky. */
export const goldSong: Song = {
  bpm: 76,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'brass', vel: 0.9, events: seq('C5:4 E5:2 G5:2 | C6:6 B5 A5 | G5:4 F5:2 E5:2 | D5:6 G4:2') },
    { inst: 'strings', vel: 0.8, events: pads(['C3+G3+E4', 'A2+E3+C4', 'F2+C3+A3', 'G2+D3+B3'], 8) },
    { inst: 'harp', vel: 0.6, events: arp(['C4+E4+G4', 'A3+C4+E4', 'F3+A3+C4', 'G3+B3+D4'], A8) },
    { inst: 'bell', vel: 0.3, events: repeat(seq('- - - G6 - - - E6'), 8, 32) },
  ],
}

/** Kolik nás je: tichý hrací strojek. */
export const countSong: Song = {
  bpm: 84,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'bell', vel: 0.6, events: seq('G5 B5 D6 B5 A5 C6 E6 C6 | B5 D6 G6 D6 A5:4 | E5 G5 C6 G5 F#5 A5 D6 A5 | G5 D5 B4 D5 G5:4') },
    { inst: 'harp', vel: 0.55, events: seq('G3:4 D3:4 | G3:4 D3:4 | C3:4 D3:4 | G3:4 G2:4') },
  ],
}
/** Perníčky: veselá kuchyňská písnička (pizzicato, fagot, zvonek). */
export const bakingSong: Song = {
  bpm: 120,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'pizz', events: seq('D5 D5 G5 D5 E5 E5 C5 - | D5 D5 B4 G4 A4:2 - - | B4 C5 D5 E5 F#5 E5 D5 C5 | B4:2 A4:2 G4:4') },
    { inst: 'bassoon', vel: 0.7, events: seq('G2:2 D3:2 C3:2 G2:2 | G2:2 D3:2 D2:2 D3:2 | G2:2 C3:2 D3:2 D2:2 | G2:2 D2:2 G2:4') },
    { inst: 'bell', vel: 0.25, events: repeat(seq('- - - - - - G6 -'), 8, 32) },
    { inst: 'hat', vel: 0.3, events: repeat(seq('- C6'), 2, 32) },
  ],
}
/** Lití olova: tajemná (ale vlídná) věštecká harfa. */
export const fortuneSong: Song = {
  bpm: 70,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'harp', vel: 0.65, events: arp(['E3+B3+E4+G4', 'C3+G3+C4+E4', 'A2+E3+A3+C4', 'B2+F#3+B3+D#4'], A8) },
    { inst: 'bell', vel: 0.45, events: seq('B5:4 G5 A5 B5 E6 | D6:4 C6 B5 A5 G5 | A5:3 B5 C6:2 E6:2 | D#6:8') },
    { inst: 'strings', vel: 0.6, events: pads(['E2+B2', 'C3+G3', 'A2+E3', 'B2+F#3'], 8) },
  ],
}
/** Prostírání: slavnostní štědrovečerní valčík. */
export const tableSong: Song = {
  bpm: 100,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'flute', events: seq('A4:2 D5 F#5 A5:2 | G5:2 F#5 E5 D5:2 | B4:2 E5 G5 B5:2 | A5:6 | A5:2 F#5 D5 A4:2 | B4:2 G5 F#5 E5:2 | D5 E5 F#5 E5 D5 C#5 | D5:6') },
    {
      inst: 'harp',
      vel: 0.6,
      events: waltzBass([
        ['D3', 'F#3+A3+D4'],
        ['G2', 'G3+B3+D4'],
        ['E3', 'G3+B3+E4'],
        ['A2', 'A3+C#4+E4'],
        ['D3', 'F#3+A3+D4'],
        ['G2', 'G3+B3+D4'],
        ['A2', 'A3+C#4+E4'],
        ['D3', 'F#3+A3+D4'],
      ]),
    },
    { inst: 'strings', vel: 0.45, events: pads(['D3+A3', 'G2+D3', 'E3+B3', 'A2+E3', 'D3+A3', 'G2+D3', 'A2+E3', 'D3+A3'], 6) },
  ],
}
/** Rozkrajování jablíčka: hvězdná noc – zvonkohra nad tichými smyčci, harfa v rozložených akordech. */
export const appleSong: Song = {
  bpm: 76,
  stepsPerBeat: 2,
  length: 64,
  tracks: [
    { inst: 'bell', vel: 0.45, events: seq('A5:3 C6 F6:4 | E6:3 D6 C6:4 | D6:3 C6 A5:4 | G5:8 | A5:3 C6 F6:4 | G6:3 F6 E6:4 | D6 E6 F6 D6 C6:4 | F6:8') },
    { inst: 'harp', vel: 0.45, events: arp(['F3+A3+C4', 'C3+E3+G3', 'D3+F3+A3', 'C3+E3+G3', 'F3+A3+C4', 'C3+E3+G3', 'Bb2+D3+F3', 'F3+A3+C4'], [0, 1, 2, 3, 4, 3, 2, 1]) },
    { inst: 'strings', vel: 0.3, events: pads(['F3+C4', 'C3+G3', 'D3+A3', 'C3+G3', 'F3+C4', 'C3+G3', 'Bb2+F3', 'F3+C4'], 8) },
  ],
}
/** Dopis od Ježíška: klidný valčík na hrací strojek a harfu. */
export const letterSong: Song = {
  bpm: 84,
  stepsPerBeat: 2,
  length: 48,
  tracks: [
    { inst: 'bell', vel: 0.55, events: seq('G5:2 E5 G5 C6:2 | B5:2 A5 G5 E5:2 | F5:2 A5 C6 F6:2 | E6:6 | D6:2 B5 G5 D5:2 | E5:2 G5 C6 E6:2 | D6 C6 B5 A5 G5 B5 | C6:6') },
    {
      inst: 'harp',
      vel: 0.5,
      events: waltzBass([
        ['C3', 'E3+G3+C4'],
        ['G2', 'G3+B3+D4'],
        ['F2', 'F3+A3+C4'],
        ['C3', 'E3+G3+C4'],
        ['G2', 'G3+B3+D4'],
        ['A2', 'A3+C4+E4'],
        ['G2', 'G3+B3+D4'],
        ['C3', 'E3+G3+C4'],
      ]),
    },
    { inst: 'strings', vel: 0.35, events: pads(['C3+G3', 'G2+D3', 'F2+C3', 'C3+G3', 'G2+D3', 'A2+E3', 'G2+D3', 'C3+G3'], 6) },
  ],
}
/** Střevíček – světnice: hravé napětí před hodem. */
export const roomSong: Song = {
  bpm: 108,
  stepsPerBeat: 2,
  length: 32,
  tracks: [
    { inst: 'pluck', vel: 0.8, events: seq('E5 G5 C6 G5 E5 G5 C6 - | D5 F5 B5 F5 D5 F5 B5 - | C5 E5 A5 E5 C5 E5 A5 G5 | F5 E5 D5 B4 C5:4') },
    { inst: 'bass', vel: 0.8, events: seq('C2:2 G2:2 C2:2 G2:2 | G1:2 D2:2 G1:2 D2:2 | A1:2 E2:2 A1:2 E2:2 | F1:2 G1:2 C2:4') },
    { inst: 'hat', vel: 0.3, events: repeat(seq('- C6'), 2, 32) },
  ],
}

export const PLACE_SONGS: Record<string, Song> = {
  drak: castleDragonSong,
  dino: dinoSong,
  ufo: spaceSong,
  mesic: moonSong,
  more: seaSong,
  pirati: pirateSong,
  pernik: gingerSong,
  zamek: castleSong,
  vata: candyFlossSong,
  led: iceSong,
  bonbon: candySong,
  velryba: whaleSong,
  kouzelnik: wizardSong,
  pyramidy: desertSong,
  turnaj: tournamentSong,
  skritci: elvesSong,
  sopka: volcanoSong,
  dzungle: jungleSong,
  jednorozci: unicornSong,
  roboti: robotSong,
}

// ---------- zvuky prostředí ----------
const now = () => audio().currentTime
const out = () => sfxOut()
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

/** Tón s klouzavou výškou (racek, velryba, opička…). */
function glide(type: OscillatorType, pts: [number, number][], peak: number, vib = 0, filter = 0) {
  const t = now()
  const len = pts[pts.length - 1][0]
  const o = osc(type, pts[0][1], t, t + len + 0.3)
  pts.slice(1).forEach(([dt, f]) => o.frequency.exponentialRampToValueAtTime(f, t + dt))
  if (vib) {
    const l = osc('sine', 5.5, t, t + len + 0.3)
    const lg = audio().createGain()
    lg.gain.value = vib
    l.connect(lg).connect(o.frequency)
  }
  const g = audio().createGain()
  env(g, t, Math.min(0.15, len * 0.2), peak, len * 0.5, 0.6, t + len * 0.7, len * 0.3)
  if (filter) {
    const f = audio().createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = filter
    o.connect(f).connect(g)
  } else o.connect(g)
  g.connect(out())
}
/** Šum s pásmovým filtrem, který se pomalu zesílí a zeslabí (vítr, dunění, jásot). */
function swell(len: number, peak: number, type: BiquadFilterType, from: number, to: number) {
  const c = audio()
  const t = c.currentTime
  const s = c.createBufferSource()
  // krátký vlastní šum (sdílený buffer z enginu není exportovaný)
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  s.buffer = buf
  s.loop = true
  const f = c.createBiquadFilter()
  f.type = type
  f.Q.value = 0.8
  f.frequency.setValueAtTime(from, t)
  f.frequency.exponentialRampToValueAtTime(to, t + len * 0.5)
  f.frequency.exponentialRampToValueAtTime(from, t + len)
  const g = c.createGain()
  env(g, t, len * 0.4, peak, len * 0.2, 0.7, t + len * 0.6, len * 0.4)
  s.connect(f).connect(g).connect(out())
  s.start(t)
  s.stop(t + len + 0.2)
}
const note = (n: string) => midiToFreq(noteToMidi(n))

const SOUNDS = {
  /** Spokojené zabručení draka – hluboké, měkké, nic strašidelného. */
  dragonHum() {
    glide('sawtooth', [[0, 62], [0.6, 74], [1.6, 58]], 0.07, 1.5, 260)
    glide('sawtooth', [[0, 93], [0.6, 111], [1.6, 87]], 0.04, 1.5, 300)
  },
  /** Zařinčení kovu (brnění, meče). */
  clink() {
    const t = now()
    for (const [dt, f] of [
      [0, 2300],
      [0.12, 2750],
    ]) {
      for (const m of [1, 1.47, 2.09]) {
        const o = osc('sine', f * m, t + dt, t + dt + 0.6)
        const g = audio().createGain()
        env(g, t + dt, 0.001, 0.05 / m, 0.35, 0.01, t + dt + 0.01, 0.1)
        o.connect(g).connect(out())
      }
      noiseHit(out(), t + dt, 0.03, 0.08, 'highpass', 5000, 0.7)
    }
  },
  thump() {
    inst.kick(out(), now(), 0, 0, 0.35)
    inst.kick(out(), now() + 0.55, 0, 0, 0.3)
  },
  hoot() {
    glide('sine', [[0, 330], [0.25, 420], [0.9, 280]], 0.08, 4)
  },
  theremin() {
    glide('sine', [[0, 600], [0.5, 1100], [1.1, 750]], 0.05, 18)
  },
  beep() {
    const t = now()
    for (let i = 0; i < 3; i++) inst.lead(out(), t + i * 0.13, rnd(700, 1600), 0.08, 0.7)
  },
  chime() {
    const t = now()
    for (let i = 0; i < 3; i++) inst.bell(out(), t + i * 0.18, rnd(1800, 3200), 0.6, 0.35)
  },
  bubbles() {
    for (let i = 0; i < 4; i++) setTimeout(() => sfx.bubble(0.35), i * 130 + Math.random() * 80)
  },
  seagull() {
    glide('sine', [[0, 1500], [0.12, 2100], [0.35, 1300]], 0.045, 30)
    setTimeout(() => glide('sine', [[0, 1600], [0.12, 2200], [0.3, 1400]], 0.04, 30), 420)
  },
  creak() {
    glide('sawtooth', [[0, 90], [0.6, 150]], 0.03, 3, 800)
  },
  tweet() {
    const t0 = Math.random() * 100
    for (let i = 0; i < 3; i++) setTimeout(() => glide('sine', [[0, 3000], [0.06, 4300]], 0.035), t0 + i * 110)
  },
  fanfare() {
    const t = now()
    ;['G4', 'C5', 'E5', 'G5'].forEach((n, i) => inst.brass(out(), t + i * 0.16, note(n), i === 3 ? 0.6 : 0.14, 0.35))
  },
  pops() {
    for (let i = 0; i < 3; i++) setTimeout(() => sfx.pop(1.2 + Math.random() * 0.6), i * 140)
  },
  sparkle() {
    sfx.sparkle()
  },
  wind() {
    swell(3, 0.05, 'bandpass', 450, 900)
  },
  whale() {
    glide('sine', [[0, 260], [0.9, 420], [2.2, 230]], 0.08, 4)
    glide('sine', [[0, 520], [0.9, 840], [2.2, 460]], 0.02, 4)
  },
  poof() {
    sfx.whoosh(0.3)
    setTimeout(() => sfx.sparkle(), 200)
  },
  crowd() {
    swell(1.6, 0.05, 'bandpass', 700, 1300)
  },
  tink() {
    const t = now()
    inst.marimba(out(), t, 2350, 0, 0.5)
    inst.marimba(out(), t + 0.22, 2350, 0, 0.45)
  },
  rumble() {
    swell(2, 0.12, 'lowpass', 90, 180)
  },
  monkey() {
    glide('triangle', [[0, 430], [0.18, 720]], 0.06)
    setTimeout(() => glide('triangle', [[0, 450], [0.2, 760]], 0.06), 260)
  },
  gliss() {
    const t = now()
    ;['G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5'].forEach((n, i) => inst.harp(out(), t + i * 0.05, note(n), 1, 0.4))
  },
  servo() {
    glide('sawtooth', [[0, 200], [0.4, 480]], 0.025, 0, 1200)
  },
}
type SoundId = keyof typeof SOUNDS

/** Které zvuky se na místě občas ozvou: [zvuk, nejkratší a nejdelší pauza v sekundách]. */
const PLACE_SOUNDS: Record<string, [SoundId, number, number][]> = {
  drak: [
    ['dragonHum', 5, 8],
    ['clink', 4, 6],
  ],
  dino: [
    ['thump', 4, 7],
    ['hoot', 6, 9],
  ],
  ufo: [
    ['theremin', 4, 6],
    ['beep', 3, 5],
  ],
  mesic: [['chime', 3, 5]],
  more: [['bubbles', 2, 4]],
  pirati: [
    ['seagull', 4, 6],
    ['creak', 5, 8],
  ],
  pernik: [['chime', 4, 7]],
  zamek: [
    ['tweet', 3, 5],
    ['fanfare', 8, 13],
  ],
  vata: [
    ['pops', 3, 5],
    ['sparkle', 4, 6],
  ],
  led: [
    ['wind', 4, 6],
    ['chime', 4, 6],
  ],
  bonbon: [['pops', 2, 4]],
  velryba: [['whale', 6, 8]],
  kouzelnik: [
    ['poof', 4, 7],
    ['chime', 4, 6],
  ],
  pyramidy: [['wind', 4, 7]],
  turnaj: [
    ['clink', 2, 4],
    ['crowd', 6, 10],
  ],
  skritci: [['tink', 2, 4]],
  sopka: [
    ['rumble', 4, 7],
    ['bubbles', 2, 4],
  ],
  dzungle: [
    ['tweet', 2, 4],
    ['monkey', 5, 8],
  ],
  jednorozci: [
    ['gliss', 4, 6],
    ['sparkle', 4, 6],
  ],
  roboti: [
    ['beep', 2, 4],
    ['servo', 4, 6],
  ],
}

// ---------- nepřetržitý zvukový podklad místa (vítr, praskání ohně, dav, hučení…) ----------
let bedNoise: AudioBuffer | null = null
function noiseBuffer() {
  const c = audio()
  if (!bedNoise) {
    bedNoise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const d = bedNoise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return bedNoise
}
type BedKind = 'wind' | 'breeze' | 'crowd' | 'hum' | 'leaves' | 'crickets' | 'rumble'
/** Smyčka šumu s filtrem a pomalým kolísáním (LFO). Vrací funkci, která ji ztlumí. */
function bed(kind: BedKind, gain: number): () => void {
  const c = audio()
  const t = c.currentTime
  const src = c.createBufferSource()
  src.buffer = noiseBuffer()
  src.loop = true
  const f = c.createBiquadFilter()
  const g = c.createGain()
  const lfo = c.createOscillator()
  const lg = c.createGain()
  const set: Record<BedKind, [BiquadFilterType, number, number, number, 'freq' | 'gain', number]> = {
    // typ filtru, frekvence, Q, rychlost kolísání (Hz), co kolísá, jak moc
    wind: ['bandpass', 520, 0.9, 0.09, 'freq', 260],
    breeze: ['bandpass', 900, 0.6, 0.12, 'gain', 0.4],
    crowd: ['bandpass', 1000, 0.7, 0.35, 'gain', 0.3],
    hum: ['lowpass', 160, 1, 0.2, 'gain', 0.25],
    leaves: ['highpass', 2600, 0.5, 0.18, 'gain', 0.5],
    crickets: ['bandpass', 4700, 12, 18, 'gain', 0.9],
    rumble: ['lowpass', 110, 0.8, 0.07, 'gain', 0.5],
  }
  const [type, freq, q, rate, what, depth] = set[kind]
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  lfo.frequency.value = rate
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 1.5)
  if (what === 'freq') {
    lg.gain.value = depth
    lfo.connect(lg).connect(f.frequency)
  } else {
    // kolísání hlasitosti kolem nastavené úrovně
    const mod = c.createGain()
    mod.gain.value = 1 - depth
    lg.gain.value = depth
    lfo.connect(lg).connect(mod.gain)
    src.connect(f).connect(mod).connect(g)
  }
  if (what === 'freq') src.connect(f).connect(g)
  g.connect(out())
  // stroj ve městě robotů / vesmír: k šumu ještě tichý hluboký tón
  let drone: OscillatorNode | null = null
  if (kind === 'hum') {
    drone = osc('sine', 55, t, t + 3600)
    const dg = c.createGain()
    dg.gain.value = 0.35
    drone.connect(dg).connect(g)
  }
  src.start(t, Math.random() * 2)
  lfo.start(t)
  return () => {
    const e = c.currentTime
    g.gain.cancelScheduledValues(e)
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), e)
    g.gain.exponentialRampToValueAtTime(0.0001, e + 0.8)
    src.stop(e + 0.9)
    lfo.stop(e + 0.9)
    drone?.stop(e + 0.9)
  }
}

/** Podklad každého místa: šumové smyčky (bed) a voda / oheň z enginu. */
const PLACE_BEDS: Record<string, ([BedKind, number] | ['water' | 'fire', number])[]> = {
  drak: [
    ['wind', 0.05],
    ['fire', 0.08],
  ],
  dino: [
    ['leaves', 0.05],
    ['crickets', 0.012],
  ],
  ufo: [['hum', 0.07]],
  mesic: [['hum', 0.045]],
  more: [['water', 0.14]],
  pirati: [
    ['water', 0.16],
    ['wind', 0.05],
  ],
  pernik: [
    ['leaves', 0.04],
    ['fire', 0.05],
  ],
  zamek: [
    ['breeze', 0.04],
    ['leaves', 0.03],
  ],
  vata: [['breeze', 0.04]],
  led: [['wind', 0.09]],
  bonbon: [['breeze', 0.035]],
  velryba: [
    ['water', 0.15],
    ['wind', 0.03],
  ],
  kouzelnik: [
    ['fire', 0.08],
    ['hum', 0.025],
  ],
  pyramidy: [['wind', 0.07]],
  turnaj: [
    ['crowd', 0.06],
    ['breeze', 0.025],
  ],
  skritci: [
    ['fire', 0.06],
    ['leaves', 0.03],
  ],
  sopka: [
    ['rumble', 0.14],
    ['fire', 0.12],
  ],
  dzungle: [
    ['leaves', 0.05],
    ['crickets', 0.018],
    ['water', 0.06],
  ],
  jednorozci: [
    ['water', 0.08],
    ['breeze', 0.03],
  ],
  roboti: [['hum', 0.08]],
}

/** Spustí občasné zvuky prostředí daného místa; vrací funkci, která je zastaví. */
export function placeAmbience(id: string): () => void {
  const timers: number[] = []
  let alive = true
  for (const [snd, min, max] of PLACE_SOUNDS[id] ?? []) {
    const next = (first: boolean) => {
      timers.push(
        window.setTimeout(
          () => {
            if (!alive) return
            SOUNDS[snd]()
            next(false)
          },
          (first ? rnd(1.2, 3) : rnd(min, max)) * 1000,
        ),
      )
    }
    next(true)
  }
  const beds = (PLACE_BEDS[id] ?? []).map(([kind, gain]) => (kind === 'water' || kind === 'fire' ? ambience(kind, gain) : bed(kind, gain)))
  return () => {
    alive = false
    timers.forEach(clearTimeout)
    beds.forEach((stop) => stop())
  }
}
