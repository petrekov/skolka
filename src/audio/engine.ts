// Jednoduchý zvukový engine nad Web Audio API.
// Veškerá hudba je syntetizovaná v prohlížeči (žádné soubory, žádné licence).
// Stanoviště můžou místo syntézy hrát nahrávku z /public/audio/<klic>.mp3 (když existuje).

let ctx: AudioContext | null = null
let master: GainNode
let musicBus: GainNode
let sfxBus: GainNode
let noiseBuf: AudioBuffer
let out: DynamicsCompressorNode
let meterNode: AnalyserNode | null = null
let muted = false

export function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.9
    const comp = (out = ctx.createDynamicsCompressor())
    comp.threshold.value = -14
    comp.ratio.value = 4
    master.connect(comp).connect(ctx.destination)
    musicBus = ctx.createGain()
    musicBus.gain.value = 0.55
    musicBus.connect(master)
    sfxBus = ctx.createGain()
    sfxBus.gain.value = 0.8
    sfxBus.connect(master)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return ctx
}

/** Pro ladění hlasitostí: analyzátor napojený na výstup (hudba + efekty). */
/** Sběrnice zvukových efektů (pro vlastní zvuky prostředí). */
export function sfxOut() {
  audio()
  return sfxBus
}

export function meter() {
  audio()
  if (!meterNode) {
    meterNode = ctx!.createAnalyser()
    meterNode.fftSize = 2048
    out.connect(meterNode)
  }
  return meterNode
}

export function unlockAudio() {
  const c = audio()
  if (c.state !== 'running') void c.resume()
  music.resumeIfBlocked()
}

export function setMuted(m: boolean) {
  muted = m
  audio()
  master.gain.setTargetAtTime(m ? 0 : 0.9, ctx!.currentTime, 0.05)
}
export const isMuted = () => muted

export function setMusicVolume(v: number) {
  audio()
  musicBus.gain.setTargetAtTime(v, ctx!.currentTime, 0.3)
}

export const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
export function noteToMidi(n: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(n)
  if (!m) throw new Error('Bad note ' + n)
  let v = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
  return v + (parseInt(m[3]) + 1) * 12
}

// ---------- nástroje ----------
export type Instrument = (dest: AudioNode, t: number, freq: number, dur: number, vel: number) => void

export function env(g: GainNode, t: number, a: number, peak: number, d: number, sustain: number, end: number, r: number) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + a)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sustain), t + a + d)
  g.gain.setValueAtTime(Math.max(0.0001, peak * sustain), Math.max(t + a + d, end))
  g.gain.exponentialRampToValueAtTime(0.0001, Math.max(t + a + d, end) + r)
}

export function osc(type: OscillatorType, freq: number, t: number, stop: number, detune = 0) {
  const o = ctx!.createOscillator()
  o.type = type
  o.frequency.value = freq
  o.detune.value = detune
  o.start(t)
  o.stop(stop)
  return o
}

function lp(freq: number, q = 0.7) {
  const f = ctx!.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = freq
  f.Q.value = q
  return f
}

export const inst: Record<string, Instrument> = {
  // pizzicato smyčce (Grieg)
  pizz(dest, t, f, _dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(Math.min(4000, f * 6), 2)
    flt.frequency.setValueAtTime(f * 8, t)
    flt.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.25)
    env(g, t, 0.004, 0.35 * vel, 0.25, 0.01, t + 0.05, 0.05)
    osc('sawtooth', f, t, t + 0.4).connect(flt)
    flt.connect(g).connect(dest)
  },
  // fagot – nízký nosový tón
  bassoon(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(900, 3)
    env(g, t, 0.03, 0.22 * vel, 0.1, 0.7, t + dur * 0.85, 0.08)
    osc('sawtooth', f, t, t + dur + 0.2).connect(flt)
    osc('square', f, t, t + dur + 0.2, 6).connect(flt)
    flt.connect(g).connect(dest)
  },
  // harmonika – polka
  accordion(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(2600, 1)
    env(g, t, 0.02, 0.13 * vel, 0.08, 0.75, t + dur * 0.9, 0.06)
    const vib = ctx!.createOscillator()
    vib.frequency.value = 5.5
    const vg = ctx!.createGain()
    vg.gain.value = 7
    vib.connect(vg)
    vib.start(t)
    vib.stop(t + dur + 0.2)
    for (const det of [-9, 0, 11]) {
      const o = osc(det === 0 ? 'square' : 'sawtooth', f, t, t + dur + 0.2, det)
      vg.connect(o.detune)
      o.connect(flt)
    }
    flt.connect(g).connect(dest)
  },
  bass(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(600)
    env(g, t, 0.005, 0.5 * vel, 0.18, 0.35, t + Math.min(dur, 0.3), 0.08)
    osc('triangle', f, t, t + dur + 0.3).connect(flt)
    osc('sawtooth', f, t, t + dur + 0.3).connect(lp(300)).connect(flt)
    flt.connect(g).connect(dest)
  },
  chord(dest, t, f, _dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(1800)
    env(g, t, 0.005, 0.07 * vel, 0.12, 0.2, t + 0.08, 0.05)
    osc('square', f, t, t + 0.35).connect(flt)
    flt.connect(g).connect(dest)
  },
  bell(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    env(g, t, 0.003, 0.18 * vel, Math.max(0.6, dur), 0.01, t + 0.01, 0.3)
    osc('sine', f, t, t + dur + 1.5).connect(g)
    const g2 = ctx!.createGain()
    env(g2, t, 0.002, 0.06 * vel, 0.25, 0.01, t + 0.01, 0.1)
    osc('sine', f * 3.01, t, t + 0.6).connect(g2)
    g.connect(dest)
    g2.connect(dest)
  },
  /** Měkký vánoční podkres (trojúhelník + sinus o oktávu výš) – světlejší než temný `pad`. */
  warm(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(2200)
    env(g, t, 0.35, 0.07 * vel, 0.3, 0.75, t + dur - 0.2, 0.6)
    osc('triangle', f, t, t + dur + 1, -4).connect(flt)
    osc('triangle', f, t, t + dur + 1, 4).connect(flt)
    osc('sine', f * 2, t, t + dur + 1).connect(flt)
    flt.connect(g).connect(dest)
  },
  /** Brnknutí jako na kytaru (katalánská kytara pod polínkem). */
  pluck(dest, t, f, _dur, vel) {
    const g = ctx!.createGain()
    const flt = ctx!.createBiquadFilter()
    flt.type = 'lowpass'
    flt.frequency.setValueAtTime(3500, t)
    flt.frequency.exponentialRampToValueAtTime(700, t + 0.4)
    env(g, t, 0.003, 0.22 * vel, 0.5, 0.01, t + 0.01, 0.2)
    osc('triangle', f, t, t + 1).connect(flt)
    osc('sawtooth', f, t, t + 1, 3).connect(flt)
    flt.connect(g).connect(dest)
  },
  pad(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(700)
    env(g, t, 0.6, 0.06 * vel, 0.2, 0.9, t + dur - 0.3, 0.8)
    osc('sawtooth', f, t, t + dur + 1, -7).connect(flt)
    osc('sawtooth', f, t, t + dur + 1, 7).connect(flt)
    flt.connect(g).connect(dest)
  },
  kick(dest, t, _f, _d, vel) {
    const o = osc('sine', 120, t, t + 0.4)
    o.frequency.setValueAtTime(140, t)
    o.frequency.exponentialRampToValueAtTime(40, t + 0.2)
    const g = ctx!.createGain()
    env(g, t, 0.002, 0.8 * vel, 0.25, 0.01, t + 0.01, 0.05)
    o.connect(g).connect(dest)
  },
  tom(dest, t, f, _d, vel) {
    const o = osc('sine', f, t, t + 0.6)
    o.frequency.setValueAtTime(f * 1.5, t)
    o.frequency.exponentialRampToValueAtTime(f, t + 0.15)
    const g = ctx!.createGain()
    env(g, t, 0.003, 0.6 * vel, 0.4, 0.01, t + 0.01, 0.1)
    o.connect(g).connect(dest)
  },
  snare(dest, t, _f, _d, vel) {
    noiseHit(dest, t, 0.18, 0.25 * vel, 'bandpass', 1800, 0.8)
  },
  hat(dest, t, _f, _d, vel) {
    noiseHit(dest, t, 0.05, 0.12 * vel, 'highpass', 7000, 0.7)
  },
  /** Tlesknutí skupiny dětí: pár rychlých šumových úderů s drobným rozptylem + krátký dozvuk. */
  clap(dest, t, _f, _d, vel) {
    // (jen střední a vyšší frekvence – slyšet je to i z malých reproduktorů tabule)
    for (let i = 0; i < 4; i++) {
      const dt = i * 0.009 + Math.random() * 0.006
      noiseHit(dest, t + dt, 0.045, 1.4 * vel, 'bandpass', 1100 + Math.random() * 600, 0.8)
    }
    noiseHit(dest, t, 0.07, 0.8 * vel, 'bandpass', 750, 1) // „tělo“ tlesknutí
    noiseHit(dest, t + 0.035, 0.22, 0.9 * vel, 'bandpass', 1300, 0.6)
  },
  /** Flétna: sinus s jemným vibratem a nádechem. */
  flute(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    env(g, t, 0.06, 0.13 * vel, 0.1, 0.8, t + dur - 0.05, 0.12)
    const o = osc('sine', f, t, t + dur + 0.4)
    const lfo = osc('sine', 5.2, t, t + dur + 0.4)
    const lg = ctx!.createGain()
    lg.gain.setValueAtTime(0, t)
    lg.gain.linearRampToValueAtTime(f * 0.006, t + 0.25)
    lfo.connect(lg).connect(o.frequency)
    o.connect(g)
    const o2 = osc('triangle', f * 2, t, t + dur + 0.4)
    const g2 = ctx!.createGain()
    g2.gain.value = 0.12
    o2.connect(g2).connect(g)
    g.connect(dest)
    noiseHit(dest, t, 0.05, 0.03 * vel, 'bandpass', f * 2, 2)
  },
  /** Harfa: měkké brnknutí s dlouhým dozvukem. */
  harp(dest, t, f, _dur, vel) {
    const g = ctx!.createGain()
    env(g, t, 0.004, 0.17 * vel, 1.6, 0.01, t + 0.01, 0.4)
    osc('sine', f, t, t + 2.2).connect(g)
    const g2 = ctx!.createGain()
    env(g2, t, 0.003, 0.06 * vel, 0.4, 0.01, t + 0.01, 0.1)
    osc('triangle', f * 2, t, t + 0.8).connect(g2)
    g.connect(dest)
    g2.connect(dest)
  },
  /** Marimba: dřevěný úder (základ + vysoká alikvota, rychle dozní). */
  marimba(dest, t, f, _dur, vel) {
    const g = ctx!.createGain()
    env(g, t, 0.002, 0.24 * vel, 0.4, 0.01, t + 0.005, 0.08)
    osc('sine', f, t, t + 0.7).connect(g)
    const g2 = ctx!.createGain()
    env(g2, t, 0.001, 0.08 * vel, 0.06, 0.01, t + 0.003, 0.02)
    osc('sine', f * 3.9, t, t + 0.2).connect(g2)
    g.connect(dest)
    g2.connect(dest)
  },
  /** Žestě (trubky pro rytíře a zámek): pila s otevírajícím se filtrem. */
  brass(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = ctx!.createBiquadFilter()
    flt.type = 'lowpass'
    flt.Q.value = 1.2
    flt.frequency.setValueAtTime(f * 1.5, t)
    flt.frequency.exponentialRampToValueAtTime(Math.min(5000, f * 7), t + 0.07)
    flt.frequency.exponentialRampToValueAtTime(Math.min(3000, f * 4), t + 0.3)
    env(g, t, 0.04, 0.1 * vel, 0.15, 0.7, t + dur - 0.05, 0.12)
    osc('sawtooth', f, t, t + dur + 0.4, -5).connect(flt)
    osc('sawtooth', f, t, t + dur + 0.4, 5).connect(flt)
    flt.connect(g).connect(dest)
  },
  /** Varhánky: několik sinusů v alikvotách, ustálený tón. */
  organ(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    env(g, t, 0.02, 0.07 * vel, 0.1, 0.85, t + dur - 0.05, 0.1)
    for (const [m, a] of [
      [1, 1],
      [2, 0.6],
      [3, 0.3],
      [4, 0.2],
    ]) {
      const gg = ctx!.createGain()
      gg.gain.value = a
      osc('sine', f * m, t, t + dur + 0.3).connect(gg).connect(g)
    }
    g.connect(dest)
  },
  /** Čipová melodie (roboti): tlumený čtverec. */
  lead(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(2600)
    env(g, t, 0.005, 0.07 * vel, 0.08, 0.6, t + Math.max(0.05, dur - 0.03), 0.05)
    osc('square', f, t, t + dur + 0.2).connect(flt)
    flt.connect(g).connect(dest)
  },
  /** Smyčce: tři rozladěné pily, pomalý nástup. */
  strings(dest, t, f, dur, vel) {
    const g = ctx!.createGain()
    const flt = lp(Math.min(2400, f * 5))
    env(g, t, 0.25, 0.05 * vel, 0.2, 0.85, t + dur - 0.1, 0.5)
    osc('sawtooth', f, t, t + dur + 0.8, -8).connect(flt)
    osc('sawtooth', f, t, t + dur + 0.8, 0).connect(flt)
    osc('sawtooth', f, t, t + dur + 0.8, 8).connect(flt)
    flt.connect(g).connect(dest)
  },
  /** Bouchnutí do polena – plný dřevěný úder: dunivé tělo, dřevěné rezonance a cvaknutí (slyšet i z malých repráků). */
  knock(dest, t, _f, _d, vel) {
    // tělo: krátké dunění s poklesem výšky
    const body = osc('sine', 230, t, t + 0.45)
    body.frequency.exponentialRampToValueAtTime(135, t + 0.12)
    const gb = ctx!.createGain()
    env(gb, t, 0.002, 1.1 * vel, 0.3, 0.01, t + 0.004, 0.06)
    body.connect(gb).connect(dest)
    // dřevěné rezonance ve středech (trojúhelník = víc alikvot, nese se to dál)
    for (const [f, p, d, type] of [
      [330, 0.8, 0.22, 'triangle'],
      [560, 0.7, 0.16, 'sine'],
      [910, 0.45, 0.11, 'sine'],
      [1480, 0.25, 0.06, 'sine'],
    ] as const) {
      const o = osc(type, f * 1.12, t, t + d + 0.2)
      o.frequency.exponentialRampToValueAtTime(f, t + 0.025)
      const g = ctx!.createGain()
      env(g, t, 0.001, p * vel, d, 0.01, t + 0.003, 0.04)
      o.connect(g).connect(dest)
    }
    noiseHit(dest, t, 0.06, 0.9 * vel, 'bandpass', 600, 1.2) // dutý „bum“
    noiseHit(dest, t, 0.02, 0.7 * vel, 'bandpass', 2600, 1) // cvaknutí
  },
}

export function noiseHit(dest: AudioNode, t: number, len: number, peak: number, type: BiquadFilterType, freq: number, q: number) {
  const s = ctx!.createBufferSource()
  s.buffer = noiseBuf
  const f = ctx!.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx!.createGain()
  env(g, t, 0.002, peak, len, 0.01, t + 0.005, 0.02)
  s.connect(f).connect(g).connect(dest)
  s.start(t, Math.random() * 1.5)
  s.stop(t + len + 0.1)
}

// ---------- sekvencer ----------
export type NoteEvent = { step: number; midi: number[]; dur: number; vel: number }
export type Track = { inst: keyof typeof inst; events: NoteEvent[]; vel?: number }
export type Song = { bpm: number; stepsPerBeat: number; length: number; tracks: Track[] }

/** "E5 E5 A4:2 - C4+E4+G4:4" → události. ":n" = délka v krocích, "-" = pauza, "|" = jen oddělovač taktu. */
export function seq(line: string, opts: { start?: number; transpose?: number; vel?: number } = {}): NoteEvent[] {
  let step = opts.start ?? 0
  const out: NoteEvent[] = []
  for (const tok of line.split(/\s+/).filter(Boolean)) {
    if (tok === '|') continue
    const [n, d] = tok.split(':')
    const dur = d ? parseFloat(d) : 1
    if (n !== '-') {
      const accent = n.endsWith('!')
      const notes = n.replace('!', '').split('+').map((x) => noteToMidi(x) + (opts.transpose ?? 0))
      out.push({ step, midi: notes, dur, vel: (opts.vel ?? 1) * (accent ? 1.3 : 1) })
    }
    step += dur
  }
  return out
}

/** Opakuje vzor (např. bicí) každých `every` kroků až do `length`. */
export function repeat(events: NoteEvent[], every: number, length: number): NoteEvent[] {
  const out: NoteEvent[] = []
  for (let off = 0; off < length; off += every) for (const e of events) out.push({ ...e, step: e.step + off })
  return out
}

class Player {
  song: Song | null = null
  private byStep = new Map<number, { track: Track; ev: NoteEvent }[]>()
  private step = 0
  private nextTime = 0
  private timer: number | null = null
  private bus: GainNode | null = null
  tempo = 1
  private el: HTMLAudioElement | null = null
  private songStart = 0
  private virtualStart = 0

  /** `file`: nahrávka /audio/<key>.mp3 (od `start` sekund); když chybí, hraje syntéza `song`. `gain` zesílí celou skladbu. */
  play(song: Song, file?: { key?: string; start?: number; gain?: number }) {
    this.stop()
    const c = audio()
    this.bus = c.createGain()
    this.bus.gain.setValueAtTime(0.0001, c.currentTime)
    this.bus.gain.exponentialRampToValueAtTime(file?.gain ?? 1, c.currentTime + 0.4)
    this.bus.connect(musicBus)
    const myBus = this.bus
    this.virtualStart = file?.start ?? 0
    if (file?.key) {
      tryFile(file.key).then((url) => {
        if (this.bus !== myBus) return
        if (url) this.playFile(url, file.start ?? 0)
        else this.playSong(song)
      })
    } else this.playSong(song)
  }

  private playFile(url: string, start: number) {
    const el = new Audio(url)
    el.loop = true
    el.preload = 'auto'
    audio().createMediaElementSource(el).connect(this.bus!)
    el.currentTime = start
    el.play().catch(() => {
      /* prohlížeč čeká na první dotyk – spustí se v unlockAudio() */
    })
    this.el = el
  }

  /** Nahrávka, kterou prohlížeč zablokoval (ještě nebyl dotyk), se spustí teď. */
  resumeIfBlocked() {
    if (this.el && this.el.paused) void this.el.play().catch(() => {})
  }

  /**
   * Kde v hudbě právě jsme (sekundy v nahrávce, u syntézy od `start` + uběhlý čas).
   * null = hudba ještě nezačala (nahrávka se načítá).
   */
  get position(): number | null {
    if (this.el) return this.el.paused || this.el.readyState < 3 ? null : this.el.currentTime
    if (this.song) return this.virtualStart + Math.max(0, audio().currentTime - this.songStart)
    return null
  }

  /** Běží teď nahrávka (ne syntéza)? */
  get isFile() {
    return this.el !== null
  }

  private playSong(song: Song) {
    this.song = song
    this.byStep.clear()
    for (const track of song.tracks)
      for (const ev of track.events) {
        const s = Math.round(ev.step * 4) / 4
        if (!this.byStep.has(s)) this.byStep.set(s, [])
        this.byStep.get(s)!.push({ track, ev })
      }
    this.step = 0
    this.nextTime = audio().currentTime + 0.1
    this.songStart = this.nextTime
    this.timer = window.setInterval(() => this.tick(), 25)
    this.tick()
  }

  private stepDur() {
    const s = this.song!
    return 60 / (s.bpm * this.tempo) / s.stepsPerBeat
  }

  private tick() {
    const c = audio()
    if (!this.song || !this.bus) return
    if (this.nextTime < c.currentTime - 0.5) this.nextTime = c.currentTime + 0.05 // po uspání karty
    // jemné kroky po čtvrtinách kvůli triolám/rytmům
    // noty se plánují s předstihem, aby hudba nevynechala, když se slabá tabule na chvilku zasekne
    while (this.nextTime < c.currentTime + 0.4) {
      const sd = this.stepDur()
      const list = this.byStep.get(this.step)
      if (list)
        for (const { track, ev } of list)
          for (const m of ev.midi) inst[track.inst](this.bus, this.nextTime, midiToFreq(m), ev.dur * sd, ev.vel * (track.vel ?? 1))
      this.step += 0.25
      if (this.step >= this.song.length) this.step = 0
      this.nextTime += sd * 0.25
    }
  }

  /** Zrychlení syntézy (nahrávky mají tempo své vlastní, ty se nemění). */
  setTempo(t: number) {
    this.tempo = t
  }

  stop() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.song = null
    if (this.el) {
      this.el.pause()
      this.el = null
    }
    if (this.bus && ctx) {
      const b = this.bus
      b.gain.cancelScheduledValues(ctx.currentTime)
      b.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15)
      setTimeout(() => b.disconnect(), 1500)
    }
    this.bus = null
    this.tempo = 1
  }
}

const fileCache = new Map<string, Promise<string | null>>()
function tryFile(key: string): Promise<string | null> {
  if (!fileCache.has(key)) {
    const url = `/audio/${key}.mp3`
    fileCache.set(
      key,
      fetch(url, { method: 'HEAD' })
        .then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('audio') ? url : null))
        .catch(() => null),
    )
  }
  return fileCache.get(key)!
}

export const music = new Player()

// ---------- zvukové efekty ----------
export const sfx = {
  pop(pitch = 1) {
    const c = audio()
    const t = c.currentTime
    const o = osc('triangle', 500 * pitch, t, t + 0.25)
    o.frequency.exponentialRampToValueAtTime(1100 * pitch, t + 0.08)
    const g = c.createGain()
    env(g, t, 0.003, 0.35, 0.15, 0.01, t + 0.01, 0.05)
    o.connect(g).connect(sfxBus)
  },
  tada() {
    const c = audio()
    const t = c.currentTime
    ;['C5', 'E5', 'G5', 'C6'].forEach((n, i) => inst.bell(sfxBus, t + i * 0.11, midiToFreq(noteToMidi(n)), 1.2, 1.2))
    ;['C4', 'E4', 'G4'].forEach((n) => inst.accordion(sfxBus, t + 0.33, midiToFreq(noteToMidi(n)), 1.2, 1.4))
  },
  /** Vlídná oslavná znělka: hrací strojek, teplý akord a zacinkání rolniček (měkčí než tada). */
  cheer() {
    const c = audio()
    const t = c.currentTime
    const m = (n: string) => midiToFreq(noteToMidi(n))
    // krátká melodie jako z hracího strojku
    ;[
      ['G5', 0],
      ['A5', 0.13],
      ['B5', 0.26],
      ['D6', 0.39],
      ['G6', 0.6],
    ].forEach(([n, d]) => inst.bell(sfxBus, t + (d as number), m(n as string), 0.5, 0.75))
    // pod tím měkký akord
    ;['G3', 'D4', 'G4', 'B4'].forEach((n) => inst.warm(sfxBus, t + 0.55, m(n), 1.3, 1.1))
    // rolničky
    for (let i = 0; i < 7; i++) inst.hat(sfxBus, t + 0.6 + i * 0.075, 0, 0, 0.5 - i * 0.05)
  },
  sparkle() {
    const c = audio()
    const t = c.currentTime
    for (let i = 0; i < 6; i++) inst.bell(sfxBus, t + i * 0.06 + Math.random() * 0.03, midiToFreq(84 + Math.floor(Math.random() * 14)), 0.4, 0.5)
  },
  whoosh(strength = 1) {
    const c = audio()
    const t = c.currentTime
    const s = c.createBufferSource()
    s.buffer = noiseBuf
    const f = c.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 0.8
    f.frequency.setValueAtTime(300, t)
    f.frequency.exponentialRampToValueAtTime(1400, t + 0.6)
    f.frequency.exponentialRampToValueAtTime(400, t + 1.4)
    const g = c.createGain()
    env(g, t, 0.35, 0.35 * strength, 0.3, 0.6, t + 0.9, 0.5)
    s.connect(f).connect(g).connect(sfxBus)
    s.start(t, Math.random())
    s.stop(t + 2)
  },
  crackle(intensity = 1) {
    const c = audio()
    const t = c.currentTime
    const n = 1 + Math.floor(Math.random() * 3 * intensity)
    for (let i = 0; i < n; i++)
      noiseHit(sfxBus, t + Math.random() * 0.12, 0.01 + Math.random() * 0.03, (0.1 + Math.random() * 0.25) * intensity, 'highpass', 1500 + Math.random() * 3000, 1)
  },
  bubble(intensity = 1) {
    const c = audio()
    const t = c.currentTime
    const base = 180 + Math.random() * 300
    const o = osc('sine', base, t, t + 0.2)
    o.frequency.exponentialRampToValueAtTime(base * 2.6, t + 0.09)
    const g = c.createGain()
    env(g, t, 0.005, 0.25 * intensity, 0.08, 0.01, t + 0.01, 0.03)
    o.connect(g).connect(sfxBus)
  },
  /** Jedna kapka vody: krátký tón, který rychle vyskočí nahoru („plink“). */
  drop(pitch = 1, vel = 1) {
    const c = audio()
    const t = c.currentTime
    const f0 = (650 + Math.random() * 900) * pitch
    const o = osc('sine', f0, t, t + 0.14)
    o.frequency.exponentialRampToValueAtTime(f0 * (1.7 + Math.random() * 0.5), t + 0.03 + Math.random() * 0.02)
    const g = c.createGain()
    env(g, t, 0.002, 0.2 * vel, 0.05, 0.01, t + 0.01, 0.04)
    o.connect(g).connect(sfxBus)
  },
  /** Šplouchnutí do vody: žbluňk a spršky kapiček (žádná rána ani basy). */
  splash(strength = 1) {
    const c = audio()
    const t = c.currentTime
    sfx.drop(0.6, 1.1 * strength) // první větší žbluňk
    noiseHit(sfxBus, t, 0.14, 0.07 * strength, 'highpass', 3500, 0.7) // jemné zašumění
    for (let i = 0; i < 11; i++) {
      const d = 60 + Math.random() * 650
      setTimeout(() => sfx.drop(0.9 + Math.random() * 0.6, (1 - d / 900) * 0.85 * strength), d)
    }
  },
  /** Syčení (rozžhavené olovo ve vodě). */
  sizzle(len = 1.2) {
    const c = audio()
    const t = c.currentTime
    const s = c.createBufferSource()
    s.buffer = noiseBuf
    const f = c.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = 2600
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.25)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(f).connect(g).connect(sfxBus)
    s.start(t, Math.random())
    s.stop(t + len + 0.05)
    for (let i = 0; i < 8; i++) noiseHit(sfxBus, t + Math.random() * len * 0.7, 0.01, 0.12, 'highpass', 3500, 1)
  },
  /** Zaťukání na dveře (dvakrát). */
  knock() {
    const c = audio()
    const t = c.currentTime
    for (const d of [0, 0.22]) inst.knock(sfxBus, t + d, 180, 0.2, 1.4)
  },
  /** Tiché „ne“ při špatné volbě. */
  nope() {
    const c = audio()
    const t = c.currentTime
    const o = osc('triangle', 260, t, t + 0.3)
    o.frequency.exponentialRampToValueAtTime(170, t + 0.25)
    const g = c.createGain()
    env(g, t, 0.01, 0.22, 0.1, 0.4, t + 0.12, 0.1)
    o.connect(lp(1200)).connect(g).connect(sfxBus)
  },
  /** Legrační „boing“ (špatná, ale vtipná volba). */
  boing() {
    const c = audio()
    const t = c.currentTime
    const o = osc('sine', 180, t, t + 0.6)
    o.frequency.setValueAtTime(180, t)
    o.frequency.exponentialRampToValueAtTime(520, t + 0.09)
    o.frequency.exponentialRampToValueAtTime(240, t + 0.5)
    const vib = osc('sine', 22, t, t + 0.6)
    const vg = c.createGain()
    vg.gain.value = 30
    vib.connect(vg).connect(o.frequency)
    const g = c.createGain()
    env(g, t, 0.01, 0.3, 0.2, 0.5, t + 0.25, 0.25)
    o.connect(g).connect(sfxBus)
  },
  /** Mňouknutí koťátka (pila přes dva rezonanční filtry, výška nahoru a dolů). */
  meow() {
    const c = audio()
    const t = c.currentTime
    const o = osc('sawtooth', 520, t, t + 0.75)
    o.frequency.setValueAtTime(520, t)
    o.frequency.linearRampToValueAtTime(780, t + 0.22)
    o.frequency.linearRampToValueAtTime(560, t + 0.65)
    const g = c.createGain()
    env(g, t, 0.05, 0.16, 0.3, 0.7, t + 0.45, 0.22)
    for (const [f0, f1] of [
      [900, 1700],
      [2400, 3000],
    ]) {
      const f = c.createBiquadFilter()
      f.type = 'bandpass'
      f.Q.value = 6
      f.frequency.setValueAtTime(f0, t)
      f.frequency.linearRampToValueAtTime(f1, t + 0.25)
      f.frequency.linearRampToValueAtTime(f0, t + 0.7)
      o.connect(f).connect(g)
    }
    g.connect(sfxBus)
  },
  /** Dopad (střevíček dopadne na zem). */
  thud() {
    const c = audio()
    const t = c.currentTime
    inst.kick(sfxBus, t, 0, 0.3, 1.3)
    noiseHit(sfxBus, t, 0.12, 0.35, 'lowpass', 900, 0.7)
  },
  /** Cinknutí trouby (hotovo). */
  ding() {
    const c = audio()
    ;[0, 0.28, 0.56].forEach((d) => inst.bell(sfxBus, c.currentTime + d, 1318, 0.9, 1))
  },
  /** Krátký tón odpočtu (pitch 1 = normální, vyšší = poslední „HOP“). */
  tick(pitch = 1) {
    const c = audio()
    inst.bell(sfxBus, c.currentTime, 660 * pitch, 0.25, pitch > 1.2 ? 1.1 : 0.7)
  },
}

/**
 * Nekonečný zvuk prostředí: tekoucí voda (šum + bublinky) nebo oheň v peci (praskání).
 * Vrací funkci, která ho ztlumí a zastaví.
 */
export function ambience(kind: 'water' | 'fire', gain = 0.3) {
  const c = audio()
  const t = c.currentTime
  const s = c.createBufferSource()
  s.buffer = noiseBuf
  s.loop = true
  const f = c.createBiquadFilter()
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 1.2)
  let lfo: OscillatorNode | null = null
  if (kind === 'water') {
    f.type = 'lowpass'
    f.frequency.value = 650
    f.Q.value = 0.4
    lfo = c.createOscillator()
    lfo.frequency.value = 0.15
    const lg = c.createGain()
    lg.gain.value = 250
    lfo.connect(lg).connect(f.frequency)
    lfo.start(t)
  } else {
    f.type = 'bandpass'
    f.frequency.value = 900
    f.Q.value = 0.5
  }
  s.connect(f).connect(g).connect(sfxBus)
  s.start(t)
  const iv = window.setInterval(
    () => (kind === 'water' ? Math.random() < 0.5 && sfx.bubble(0.25) : sfx.crackle(0.6)),
    kind === 'water' ? 380 : 160,
  )
  return () => {
    window.clearInterval(iv)
    const n = c.currentTime
    g.gain.cancelScheduledValues(n)
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n)
    g.gain.exponentialRampToValueAtTime(0.0001, n + 0.6)
    s.stop(n + 0.7)
    lfo?.stop(n + 0.7)
  }
}
