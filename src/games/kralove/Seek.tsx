import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { ksfx, seekSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, Dots, IMG, KINGS, NextButton, Riders, StartButton, useStation, wobble } from './common'

// Hvězda za mrakem: hvězda se schová za jeden ze tří mraků a mraky se začnou prohazovat.
// Celá třída sleduje ten svůj očima i prstem a nakonec všichni volají, kde hvězda je.
// Celé promíchání je pro každý mrak jedna předem spočítaná animace (jen transform).

const SLOT_X = [0.17, 0.46, 0.75]
const SLOT_Y = 0.47
/** Kolikrát se mraky prohodí a jak dlouho trvá jedno prohození (ms). */
const PLAN = [
  { swaps: 1, ms: 1700 },
  { swaps: 2, ms: 1500 },
  { swaps: 3, ms: 1350 },
  { swaps: 3, ms: 1100 },
  { swaps: 4, ms: 1000 },
  { swaps: 5, ms: 850 },
]
const REST = 220 // chvilka klidu mezi prohozeními

type Round = { star: number; path: number[][] } // path[krok][mrak] = místo mraku
function makeRounds(): Round[] {
  let last = -1
  return PLAN.map(({ swaps }) => {
    const star = Math.floor(Math.random() * 3)
    let path: number[][]
    // hvězda se musí aspoň jednou pohnout a neskončí dvakrát za sebou na stejném místě
    do {
      path = [[0, 1, 2]]
      let prev = ''
      for (let i = 0; i < swaps; i++) {
        let a: number, b: number
        do {
          a = Math.floor(Math.random() * 3)
          b = (a + 1 + Math.floor(Math.random() * 2)) % 3
        } while ([a, b].sort().join() === prev)
        prev = [a, b].sort().join()
        const now = [...path[path.length - 1]]
        ;[now[a], now[b]] = [now[b], now[a]]
        path.push(now)
      }
    } while (path.every((p) => p[star] === star) || path[swaps][star] === last)
    last = path[swaps][star]
    return { star, path }
  })
}

type Phase = 'ready' | 'show' | 'hide' | 'mix' | 'ask' | 'found' | 'done'

export default function Seek({ onDone }: StationProps) {
  const rounds = useMemo(makeRounds, [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [r, setR] = useState(0)
  const [peek, setPeek] = useState<number[]>([]) // mraky, které se ukázaly jako prázdné
  const [walking, setWalking] = useState(false)
  const clouds = useRef<(HTMLButtonElement | null)[]>([])
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(seekSong, 0.4, [`${IMG}/mrak.webp`, `${IMG}/veci/hvezda.webp`, ...KINGS.map((k) => `${IMG}/jede-${k.id}.webp`)])
  const { star, path } = rounds[r]
  const { swaps, ms } = PLAN[r]

  const at = (slot: number, dy = 0, s = 1) => `translate3d(${SLOT_X[slot] * vw}px, ${(SLOT_Y + dy) * vh}px, 0) scale(${s})`
  const mixed = phase === 'ask' || phase === 'found'
  const place = path[mixed ? swaps : 0]

  useLayoutEffect(() => {
    if (phase !== 'mix') return
    const total = swaps * (ms + REST)
    const anims = clouds.current.map((el, c) => {
      const frames: Keyframe[] = [{ transform: at(path[0][c]), offset: 0 }]
      for (let i = 0; i < swaps; i++) {
        const [from, to] = [path[i][c], path[i + 1][c]]
        const t = i * (ms + REST)
        frames.push({ transform: at(from), offset: t / total, easing: 'ease-in' })
        if (from !== to) {
          // jeden mrak letí horem, druhý spodem
          const mid = (SLOT_X[from] + SLOT_X[to]) / 2
          const up = from < to
          frames.push({ transform: `translate3d(${mid * vw}px, ${(SLOT_Y + (up ? -0.12 : 0.1)) * vh}px, 0) scale(${up ? 0.94 : 1.06})`, offset: (t + ms / 2) / total, easing: 'ease-out' })
        }
        frames.push({ transform: at(to), offset: (t + ms) / total })
      }
      frames.push({ transform: at(path[swaps][c]), offset: 1 })
      return el!.animate(frames, { duration: total, fill: 'both' })
    })
    const beats = Array.from({ length: swaps }, (_, i) => window.setTimeout(() => sfx.whoosh(0.35), i * (ms + REST)))
    anims[0].onfinish = () => setPhase('ask')
    return () => {
      beats.forEach(clearTimeout)
      anims.forEach((a) => a.cancel())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, r, vw, vh])

  const start = (i: number) => {
    setR(i)
    setPeek([])
    setPhase('show')
    sfx.sparkle()
    later(2600, () => setPhase('hide'))
    later(3700, () => setPhase('mix'))
  }

  const pick = (c: number) => {
    if (phase !== 'ask' || peek.includes(c)) return
    if (c !== star) {
      setPeek([...peek, c])
      sfx.nope()
      wobble(clouds.current[c]!.firstElementChild!, 3)
      return
    }
    setPhase('found')
    sfx.cheer()
    ksfx.steps(8)
    setWalking(true)
    later(2000, () => setWalking(false))
    later(3000, () => (r + 1 < rounds.length ? start(r + 1) : setPhase('done')))
  }

  const riderW = Math.min(vw * 0.32, vh * 0.56)
  const steps = r + (phase === 'found' || phase === 'done' ? 1 : 0)
  const open = (c: number) => phase === 'show' || peek.includes(c) || (phase === 'found' && c === star)

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-nebe.webp)` }}>
      {phase !== 'ready' && phase !== 'done' && (
        <>
          <div className={'k-hidden-star' + (phase === 'show' || phase === 'hide' || phase === 'found' ? ' on' : '')} style={{ transform: at(place[star]) }}>
            <img src={`${IMG}/veci/hvezda.webp`} alt="Hvězda" draggable={false} />
          </div>
          {[0, 1, 2].map((c) => (
            <button key={c} ref={(el) => (clouds.current[c] = el)} className={'k-cloud' + (open(c) ? ' up' : '')} style={{ transform: at(place[c]) }} onClick={() => pick(c)} aria-label="Mrak">
              <span>
                <img src={`${IMG}/mrak.webp`} alt="" draggable={false} />
              </span>
            </button>
          ))}
        </>
      )}
      {(phase === 'done' || phase === 'ready') && <img className="k-camp-star" src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} style={{ left: '66%', top: '20%', height: '32vh' }} />}

      <div className="k-caravan quick" style={{ width: riderW, transform: `translate3d(${vw * 0.02 + (steps / rounds.length) * (vw * 0.68 - riderW)}px, 0, 0)` }}>
        <Riders walking={walking} />
      </div>

      {phase === 'ready' && <Banner title="Hvězda za mrakem" sub="Hvězda se schová a mraky se zamíchají. Sledujte ji očima i prstem!" />}
      {(phase === 'show' || phase === 'hide') && <Banner id={'s' + r} small title="Tady je hvězda!" />}
      {phase === 'mix' && <Banner id={'m' + r} small title="Sledujte ten mrak…" />}
      {phase === 'ask' && <Banner id={'a' + r} small title={peek.length ? 'Tady není. Kde tedy je?' : 'Kde je hvězda? Ukažte!'} />}
      {phase === 'found' && <Banner id={'f' + r} small title="Tady je! Králové jdou dál." />}
      {phase === 'done' && <Banner id="done" title="Našli jste cestu!" sub="Hvězda se vám neztratila. Králové můžou jít dál." />}
      {phase === 'ready' && <StartButton top="16vh" onClick={() => start(0)} />}
      {phase !== 'ready' && phase !== 'done' && <Dots n={rounds.length} at={r} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
