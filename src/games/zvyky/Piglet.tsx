import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { goldSong, pigSong } from '../../audio/places'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle } from './cover'
import './zvyky.css'

// Zlaté prasátko: kdo na Štědrý den vydrží celý den nejíst, uvidí večer zlaté prasátko.
// Z dálky na děti letí dárky a jídlo (zvětšují se). Před jídlem se musí skrčit,
// dárky můžou chytit. (Neověřuje se.) Nakonec se zjeví obří zlaté prasátko.

const IMG = '/img/zvyky/prase'

type Thing = { id: string; food: boolean }
export const THINGS: Thing[] = [
  { id: 'cukrovi', food: true },
  { id: 'rohlicek', food: true },
  { id: 'bonbon', food: true },
  { id: 'lizatko', food: true },
  { id: 'cokolada', food: true },
  { id: 'pernik', food: true },
  { id: 'jablko', food: true },
  { id: 'darek-cerveny', food: false },
  { id: 'darek-modry', food: false },
  { id: 'medvidek', food: false },
  { id: 'konik', food: false },
  { id: 'brusle', food: false },
]

const DODGE = 24 // kolikrát se děti skrčí před jídlem
const GIFTS = 8 // dárky mezi tím
const COUNT = DODGE + GIFTS
const FLY_S = 2.1 // jak dlouho letí jedna věc z dálky až k dětem
const GAP_S = 1.75 // mezi věcmi

type Phase = 'ready' | 'play' | 'pig' | 'done'
type Flying = { n: number; thing: Thing; dx: number; dy: number; rot: number }

/** Pořadí: jídlo po skupinkách 2–4 kusů, mezi nimi vždy jeden dárek. */
function makeRun(): Thing[] {
  const food = THINGS.filter((t) => t.food)
  const gifts = THINGS.filter((t) => !t.food)
  // DODGE kusů jídla rozdělit do GIFTS + 1 skupin po 2–4
  const groups = Array<number>(GIFTS + 1).fill(2)
  let left = DODGE - groups.length * 2
  while (left > 0) {
    const g = Math.floor(Math.random() * groups.length)
    if (groups[g] < 4) {
      groups[g]++
      left--
    }
  }
  const foodSeq = Array.from({ length: Math.ceil(DODGE / food.length) }, () => shuffle(food)).flat()
  const giftSeq = Array.from({ length: Math.ceil(GIFTS / gifts.length) }, () => shuffle(gifts)).flat()
  const run: Thing[] = []
  groups.forEach((n, i) => {
    run.push(...foodSeq.splice(0, n))
    if (i < GIFTS) run.push(giftSeq[i])
  })
  return run
}

export default function Piglet({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [flying, setFlying] = useState<Flying[]>([])
  const [count, setCount] = useState(0)
  const timers = useRef<number[]>([])
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  useEffect(() => {
    preload(['/img/zvyky/prase-pozadi.webp', `${IMG}/zlate.webp`, ...THINGS.map((t) => `${IMG}/${t.id}.webp`)])
    setMusicVolume(0.35)
    music.play(pigSong)
    return () => {
      timers.current.forEach(clearTimeout)
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  const start = () => {
    const run = makeRun()
    setPhase('play')
    setCount(0)
    run.forEach((thing, n) => {
      const t0 = 1200 + n * GAP_S * 1000
      later(t0, () => {
        const side = Math.random() < 0.5 ? -1 : 1
        const f: Flying = { n, thing, dx: side * (8 + Math.random() * 18), dy: 8 + Math.random() * 18, rot: (Math.random() - 0.5) * 70 }
        setFlying((fl) => [...fl, f])
        sfx.whoosh(0.35)
      })
      // když se věc blíží, ozve se – jídlo tiknutím (skrčit se), dárek zacinkáním (chytit)
      later(t0 + FLY_S * 520, () => {
        if (thing.food) sfx.tick(1)
        else sfx.sparkle()
      })
      later(t0 + FLY_S * 900, () => {
        if (thing.food) sfx.whoosh(1)
        else sfx.pop(1.3)
        setCount(n + 1)
      })
      later(t0 + FLY_S * 1000 + 100, () => {
        setFlying((fl) => fl.filter((x) => x.n !== n))
      })
    })
    const end = 1200 + (COUNT - 1) * GAP_S * 1000 + FLY_S * 1000 + 1200
    later(end, () => {
      setPhase('pig')
      music.stop()
      sfx.whoosh(0.6)
    })
    later(end + 900, () => {
      sfx.cheer()
      sfx.sparkle()
      music.play(goldSong)
      setMusicVolume(0.45)
    })
    later(end + 2600, () => setPhase('done'))
  }

  const showPig = phase === 'pig' || phase === 'done'

  return (
    <div className={'layer v-bg z-pig-game' + (showPig ? ' pig' : '')} style={{ backgroundImage: 'url(/img/zvyky/prase-pozadi.webp)' }}>
      <Snow count={50} opacity={0.5} />

      {flying.map((f) => (
        <div
          key={f.n}
          className="z-thing"
          style={{ ['--dx' as string]: `${f.dx}vw`, ['--dy' as string]: `${f.dy}vh`, ['--rot' as string]: `${f.rot}deg`, animationDuration: `${FLY_S}s` } as CSSProperties}
        >
          <img src={`${IMG}/${f.thing.id}.webp`} alt="" draggable={false} />
        </div>
      ))}

      {showPig && (
        <div className="z-pig">
          <span className="z-rays" />
          <span className="z-pig-glow" />
          <img src={`${IMG}/zlate.webp`} alt="Zlaté prasátko" draggable={false} />
        </div>
      )}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Zlaté prasátko</h1>
            <p className="subtitle">Kdo vydrží nejíst, uvidí zlaté prasátko! Před jídlem se skrčte, dárky chytejte.</p>
          </>
        )}
        {phase === 'play' && (
          <h1 className="title v-title z-small-title">
            {count} z {COUNT}
          </h1>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Zlaté prasátko!</h1>
            <p className="subtitle">Vydrželi jste a nesnědli ani drobeček – proto se vám zjevilo zlaté prasátko.</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto', marginTop: '24vh' }} onClick={start}>
            Start
          </button>
        </div>
      )}
      {phase === 'done' && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
