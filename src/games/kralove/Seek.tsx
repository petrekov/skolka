import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { ksfx, seekSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { getKids } from '../zvyky/kids'
import { Banner, BG_H, BG_W, IMG, KINGS, NextButton, Riders, StartButton, useStation } from './common'

// Chyť hvězdu: postřehová hra. Kometa se rozzáří pokaždé jinde a jen na chviličku.
// Kdo ji stihne ťuknout, posune karavanu. Chytá se tolikrát, kolik je dětí, a čím dál rychleji.

const SLOW = 2300 // jak dlouho hvězda svítí na začátku…
const FAST = 1150 // …a na konci (ms)
const GAP = 350

type Phase = 'ready' | 'play' | 'done'
type Shot = { n: number; x: number; y: number }

export default function Seek({ onDone }: StationProps) {
  const goal = useMemo(() => Math.max(8, getKids()), [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [hits, setHits] = useState(0)
  const [shot, setShot] = useState<Shot | null>(null)
  const [caught, setCaught] = useState(false)
  const [walking, setWalking] = useState(false)
  const last = useRef<Shot>({ n: 0, x: 0.45, y: 0.4 })
  const misses = useRef(0)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(seekSong, 0.4, [`${IMG}/veci/hvezda.webp`, ...KINGS.map((k) => `${IMG}/jede-${k.id}.webp`)])

  // drobné hvězdičky na obloze jsou jen ozdoba
  const deco = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ x: 4 + ((i * 5.7 + Math.random() * 3) % 88), y: 17 + Math.random() * 46, s: 0.35 + Math.random() * 0.35 })), [])

  const next = () => {
    const p = last.current
    let x = 0
    let y = 0
    do {
      x = 0.08 + Math.random() * 0.76
      y = 0.24 + Math.random() * 0.34
    } while (Math.hypot(x - p.x, (y - p.y) * 0.6) < 0.24)
    last.current = { n: p.n + 1, x, y }
    setCaught(false)
    setShot(last.current)
    sfx.pop(1.5)
  }

  // když ji nikdo nestihne, schová se a ukáže se jinde
  useEffect(() => {
    if (phase !== 'play' || !shot || caught) return
    const show = SLOW + (FAST - SLOW) * (hits / goal) + Math.min(3, misses.current) * 250
    const t = window.setTimeout(() => {
      misses.current++
      setShot(null)
      later(GAP, next)
    }, show)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot, caught, phase])

  const grab = () => {
    if (!shot || caught) return
    misses.current = 0
    setCaught(true)
    sfx.sparkle()
    ksfx.steps(3)
    setWalking(true)
    const h = hits + 1
    setHits(h)
    later(700, () => setWalking(false))
    if (h < goal) later(GAP, next)
    else
      later(900, () => {
        setPhase('done')
        sfx.cheer()
      })
  }

  const riderW = Math.min(vw * 0.36, vh * 0.66)

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-nebe.webp)` }}>
      {deco.map((s, i) => (
        <i key={i} className="k-tiny" style={{ left: `${s.x}%`, top: `${s.y}%`, scale: String(s.s) }} />
      ))}
      {phase === 'play' && shot && (
        <button key={shot.n} className={'k-catch' + (caught ? ' got' : '')} style={{ left: `${shot.x * 100}%`, top: `${shot.y * 100}%` }} onPointerDown={grab} aria-label="Hvězda">
          <img src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} />
        </button>
      )}
      {phase === 'done' && <img className="k-camp-star" src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} style={{ left: '66%', top: '20%', height: '32vh' }} />}

      <div className="k-caravan quick" style={{ width: riderW, transform: `translate3d(${vw * 0.02 + (hits / goal) * (vw * 0.68 - riderW)}px, 0, 0)` }}>
        <Riders walking={walking} />
      </div>

      {phase === 'ready' && <Banner title="Chyťte hvězdu!" sub="Pokaždé se rozzáří jinde a jen na chviličku. Kdo ji stihne ťuknout, posune krále dál." />}
      {phase === 'play' && hits === 0 && <Banner id="p" small title="Rychle, kde je?" />}
      {phase === 'done' && <Banner id="done" title="Našli jste cestu!" sub="Hvězda vede krále rovnou do Betléma." />}
      {phase === 'ready' && (
        <StartButton
          top="10vh"
          onClick={() => {
            setPhase('play')
            later(900, next)
          }}
        />
      )}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
