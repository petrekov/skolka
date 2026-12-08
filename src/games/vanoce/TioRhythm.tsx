import { useEffect, useMemo, useRef, useState } from 'react'
import { music, setMusicVolume, sfx, type NoteEvent, type Song } from '../../audio/engine'
import { xmasAmbient } from '../../audio/songs'
import type { StationProps } from '../../components/GameShell'
import './vanoce.css'

// Rytmická ozvěna s polínkem Tió: polínko zabubnuje rytmus (Poslouchejte), děti ho
// zopakují tleskáním (Teď vy!) – k tomu zní tleskání, a z polínka při každém tlesknutí vypadne pamlsek.

const BPM = 96
const STEPS = 8 // osminy v jednom taktu 4/4
const ROUNDS = 3 // kolikrát se každý rytmus zopakuje (ukázka + děti)
/** x = tlesk, . = pauza (osminy) – od nejjednoduššího po těžší */
const PATTERNS = ['x.x.x.x.', 'x.x.xxx.', 'xx..xx..', 'x..xx.x.', 'xxxxx.x.', 'x.xxx.xx']
export const TREATS = ['turron', 'darek-cerveny', 'darek-zeleny', 'lizatko', 'mince', 'pomeranc', 'pernicek', 'hulka']

type Bar = { pattern: string; demo: boolean; count?: boolean }

/** Celý program po taktech: 1 takt předpočítávání, pak ukázka / děti … */
function program(): Bar[] {
  const bars: Bar[] = [{ pattern: '........', demo: true, count: true }]
  for (const p of PATTERNS) for (let r = 0; r < ROUNDS; r++) bars.push({ pattern: p, demo: true }, { pattern: p, demo: false })
  return bars
}

const note = (step: number, midi: number[], dur: number, vel = 1): NoteEvent => ({ step, midi, dur, vel })

/** Jemný hudební podkres (brnkaná kytara C–G–Am–F, měkký bas, zvonek) + hlasité ťukání a tleskání polínka. */
function buildSong(bars: Bar[]): Song {
  const bass: NoteEvent[] = []
  const chords: NoteEvent[] = []
  const drum: NoteEvent[] = []
  const tick: NoteEvent[] = []
  const claps: NoteEvent[] = []
  const bells: NoteEvent[] = []
  const prog = [
    [36, [60, 64, 67]],
    [43, [59, 62, 67]],
    [45, [60, 64, 69]],
    [41, [60, 65, 69]],
  ] as const
  bars.forEach((b, i) => {
    const s0 = i * STEPS
    for (let beat = 0; beat < 4; beat++) tick.push(note(s0 + beat * 2, [beat === 0 ? 96 : 89], 0.5, b.count ? 1 : 0.5))
    if (b.count) return
    const [root, ch] = prog[i % 4]
    // kytarové brnkání akordu po osminách (rozložený akord) + měkký bas
    bass.push(note(s0, [root + 12], STEPS))
    const arp = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[1]]
    arp.forEach((m, k) => chords.push(note(s0 + k, [m], 1, k % 2 ? 0.6 : 0.85)))
    if (i % 2) bells.push(note(s0, [ch[2] + 12], 2, 0.8))
    // ukázka: polínko hlasitě tleská a ťuká rytmus; děti: tleskání jako opora (o něco tišší)
    ;[...b.pattern].forEach((c, k) => {
      if (c !== 'x') return
      if (b.demo) drum.push(note(s0 + k, [52], 1, 1)), claps.push(note(s0 + k, [52], 1, 1))
      else claps.push(note(s0 + k, [52], 1, 0.85))
    })
  })
  return {
    bpm: BPM,
    stepsPerBeat: 2,
    length: bars.length * STEPS + 16,
    tracks: [
      { inst: 'warm', events: bass, vel: 0.6 },
      { inst: 'pluck', events: chords, vel: 0.4 },
      { inst: 'bell', events: bells, vel: 0.25 },
      { inst: 'knock', events: drum, vel: 2.6 },
      { inst: 'hat', events: tick, vel: 0.5 },
      { inst: 'clap', events: claps, vel: 2.4 },
    ],
  }
}

type Drop = { id: number; kind: string; dx: number; land: number; rot: number }

export default function TioRhythm({ onDone }: StationProps) {
  const bars = useMemo(program, [])
  const song = useMemo(() => buildSong(bars), [bars])
  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready')
  const [pos, setPos] = useState({ bar: 0, step: -1 })
  const [bounce, setBounce] = useState(0)
  const [clap, setClap] = useState(0)
  const [drops, setDrops] = useState<Drop[]>([])
  const dropId = useRef(0)
  const last = useRef(-1)

  useEffect(() => {
    setMusicVolume(0.35)
    music.play(xmasAmbient)
    for (const t of TREATS) new Image().src = `/img/vanoce/pamlsky/${t}.webp`
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  // synchronizace s hudbou: pozice v osminách podle zvukových hodin
  useEffect(() => {
    if (phase !== 'play') return
    let raf = 0
    const total = bars.length * STEPS
    const loop = () => {
      const t = music.position
      if (t !== null) {
        const step = Math.floor((t * BPM * 2) / 60)
        for (let s = last.current + 1; s <= Math.min(step, total - 1); s++) {
          const b = bars[Math.floor(s / STEPS)]
          if (b.pattern[s % STEPS] !== 'x') continue
          if (b.demo) setBounce((n) => n + 1)
          else {
            setClap((n) => n + 1)
            const id = ++dropId.current
            const kind = TREATS[id % TREATS.length]
            setDrops((d) => [...d.slice(-60), { id, kind, dx: (Math.random() - 0.5) * 70, land: Math.random() * 6, rot: (Math.random() - 0.5) * 120 }])
          }
        }
        last.current = Math.max(last.current, step)
        if (step >= total) {
          setPhase('done')
          sfx.tada()
          music.play(xmasAmbient)
          return
        }
        setPos({ bar: Math.floor(step / STEPS), step: step % STEPS })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, bars])

  const start = () => {
    last.current = -1
    setDrops([])
    setPos({ bar: 0, step: -1 })
    setMusicVolume(1)
    // syntéza je proti nahrávkám v ostatních hrách tišší – celou skladbu zesílíme
    music.play(song, { gain: 3 })
    setPhase('play')
  }

  const bar = bars[pos.bar] ?? bars[0]
  const label = phase !== 'play' ? '' : bar.count ? 'Připravte se…' : bar.demo ? 'Poslouchejte' : 'Teď vy!'

  return (
    <div className="layer v-bg v-tio" style={{ backgroundImage: 'url(/img/vanoce/katalansko.webp)' }}>
      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Tleskejte s polínkem</h1>
            <p className="subtitle">Polínko zabubnuje – a vy to po něm zopakujete tleskáním!</p>
          </>
        )}
        {phase === 'play' && (
          <>
            <h1 key={label} className={'title v-title v-route' + (bar.demo ? '' : ' v-you')}>
              {label}
            </h1>
            <div className={'v-rhythm' + (bar.demo ? ' demo' : ' you')}>
              {[...bar.pattern].map((c, i) => (
                <i key={i} className={(c === 'x' ? 'hit' : 'rest') + (i === pos.step ? ' now' : '') + (i < pos.step ? ' past' : '')}>
                  {c === 'x' && !bar.demo && <img src="/img/vanoce/pamlsky/ruce.webp" alt="" draggable={false} />}
                </i>
              ))}
            </div>
          </>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Bravo!</h1>
            <p className="subtitle">Tió vám děkuje. To byla ale hromada dobrot!</p>
          </>
        )}
      </div>

      <div className="v-tio-wrap">
        <img key={bounce} className={'v-tio-log' + (bounce ? ' hop' : '')} src="/img/vanoce/tio.webp" alt="Tió" draggable={false} />
        {drops.map((d) => (
          <img
            key={d.id}
            className="v-treat"
            src={`/img/vanoce/pamlsky/${d.kind}.webp`}
            alt=""
            draggable={false}
            style={{ ['--dx' as string]: `${d.dx}vmin`, ['--land' as string]: `${d.land}vmin`, ['--rot' as string]: `${d.rot}deg` }}
          />
        ))}
      </div>
      {phase === 'play' && !bar.demo && <img key={clap} className="v-clap" src="/img/vanoce/pamlsky/ruce.webp" alt="" draggable={false} />}

      {phase === 'ready' && (
        <button className="big-btn green next-btn" onClick={start}>
          Start
        </button>
      )}
      {phase === 'done' && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
