import { useState } from 'react'
import { sfx } from '../../audio/engine'
import { ksfx, seekSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle, useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, Dots, IMG, KINGS, NextButton, Riders, StartButton, useStation } from './common'

// Kam ukazuje hvězda: na nebi jsou samé stejné hvězdy, jedna z nich se na chvilku ukáže
// jako kometa a zase se schová. Děti ťuknou na tu pravou a karavana popojede.

const STARS = [5, 7, 9, 11, 13, 15, 17] // kolik hvězd je v kterém kole
const SHOW = [2000, 1700, 1500, 1300, 1150, 1000, 900] // jak dlouho je kometa vidět (ms)

type Star = { x: number; y: number; s: number }
type Phase = 'ready' | 'show' | 'pick' | 'hit' | 'done'

/** Rozmístí n hvězd po obloze tak, aby se na žádnou nedalo ťuknout omylem místo jiné. */
function scatter(n: number): Star[] {
  const cols = Math.ceil(Math.sqrt(n * 2.1))
  const rows = Math.ceil(n / cols)
  const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n)
  return cells.map((c) => ({
    x: 0.05 + (((c % cols) + 0.5 + (Math.random() - 0.5) * 0.45) / cols) * 0.84,
    y: 0.21 + ((Math.floor(c / cols) + 0.5 + (Math.random() - 0.5) * 0.4) / rows) * 0.44,
    s: 0.85 + Math.random() * 0.3,
  }))
}

export default function Seek({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [round, setRound] = useState(0)
  const [stars, setStars] = useState<Star[]>(() => scatter(STARS[0]))
  const [target, setTarget] = useState(0)
  const [flash, setFlash] = useState(false)
  const [wrong, setWrong] = useState<number[]>([])
  const [walking, setWalking] = useState(false)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(seekSong, 0.4, [`${IMG}/veci/hvezda.webp`, ...KINGS.map((k) => `${IMG}/jede-${k.id}.webp`)])

  const show = (r: number, wait: number) => {
    setPhase('show')
    later(wait, () => {
      setFlash(true)
      sfx.sparkle()
    })
    later(wait + SHOW[r], () => setFlash(false))
    later(wait + SHOW[r] + 350, () => setPhase('pick'))
  }
  const start = (r: number) => {
    const s = scatter(STARS[r])
    setRound(r)
    setStars(s)
    setTarget(Math.floor(Math.random() * s.length))
    setWrong([])
    show(r, 1100)
  }

  const pick = (i: number) => {
    if (phase !== 'pick' || wrong.includes(i)) return
    if (i !== target) {
      sfx.nope()
      const w = [...wrong, i]
      setWrong(w)
      if (w.length % 2 === 0) show(round, 600) // dvakrát vedle → hvězda se ukáže znovu
      return
    }
    setPhase('hit')
    sfx.cheer()
    setWalking(true)
    later(300, () => ksfx.steps(9))
    later(2300, () => setWalking(false))
    later(2900, () => {
      if (round + 1 < STARS.length) start(round + 1)
      else setPhase('done')
    })
  }

  const passed = phase === 'hit' ? round + 1 : phase === 'done' ? STARS.length : round
  const comet = flash || phase === 'hit' || phase === 'done'
  const riderW = Math.min(vw * 0.36, vh * 0.66)
  const t = stars[target]

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-nebe.webp)` }}>
      {phase !== 'ready' &&
        phase !== 'done' &&
        stars.map((s, i) => (
          <button
            key={round + '-' + i}
            className={'k-star' + (wrong.includes(i) ? ' wrong' : '') + (comet && i === target ? ' off' : '')}
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
            onClick={() => pick(i)}
            aria-label="Hvězda"
          >
            <i style={{ scale: String(s.s), animationDelay: `${-i * 0.37}s` }} />
          </button>
        ))}
      {phase !== 'ready' && t && (
        <img className={'k-comet' + (comet ? ' on' : '')} src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%` }} />
      )}

      <div className="k-caravan" style={{ width: riderW, transform: `translate3d(${vw * 0.02 + (passed / STARS.length) * (vw * 0.71 - riderW)}px, 0, 0)` }}>
        <Riders walking={walking} />
      </div>

      {phase === 'ready' && <Banner title="Kam ukazuje hvězda?" sub="Dobře se dívejte! Jedna hvězda na chvilku zazáří a pak se zase schová." />}
      {phase === 'show' && <Banner id="show" small title="Pozor, dívejte se…" />}
      {phase === 'pick' && <Banner id="pick" small title="Která hvězda to byla?" />}
      {phase === 'hit' && <Banner id="hit" small title="To je ona! Jedeme!" />}
      {phase === 'done' && <Banner id="done" title="Našli jste cestu!" sub="Hvězda vede krále rovnou do Betléma." />}
      {phase === 'ready' && <StartButton top="10vh" onClick={() => start(0)} />}
      {phase !== 'ready' && phase !== 'done' && <Dots n={STARS.length} at={round} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
