import { useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { ksfx, seekSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, Dots, IMG, KINGS, NextButton, Riders, StartButton, useStation } from './common'

// Chyť hvězdu: kometa se rozzáří pokaždé jinde, všichni na ni ukážou a někdo ji ťukne.
// Hvězda čeká, dokud ji někdo neťukne, takže nevadí, když tabule reaguje pomalu. Je na šesti
// pevných místech, chytací plocha je celá šestina oblohy a obrázek je pořád tentýž (jen se posune).

const GOAL = 8
const SPOTS = [
  { x: 0.16, y: 0.3 },
  { x: 0.46, y: 0.27 },
  { x: 0.77, y: 0.3 },
  { x: 0.2, y: 0.55 },
  { x: 0.5, y: 0.53 },
  { x: 0.79, y: 0.56 },
]

type Phase = 'ready' | 'play' | 'done'

export default function Seek({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [hits, setHits] = useState(0)
  const [spot, setSpot] = useState(1)
  const [lit, setLit] = useState(false)
  const [walking, setWalking] = useState(false)
  const busy = useRef(true)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(seekSong, 0.4, [`${IMG}/veci/hvezda.webp`, ...KINGS.map((k) => `${IMG}/jede-${k.id}.webp`)])

  const show = () => {
    setLit(true)
    busy.current = false
    sfx.pop(1.5)
  }

  const grab = () => {
    if (busy.current) return
    busy.current = true
    setLit(false)
    sfx.sparkle()
    ksfx.steps(3)
    setWalking(true)
    const h = hits + 1
    setHits(h)
    later(900, () => setWalking(false))
    if (h < GOAL) {
      // přesune se až ve tmě
      later(500, () => setSpot((s) => (s + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length))
      later(1100, show)
    } else
      later(1100, () => {
        setPhase('done')
        sfx.cheer()
      })
  }

  const riderW = Math.min(vw * 0.36, vh * 0.66)
  const at = SPOTS[spot]

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-nebe.webp)` }}>
      {phase !== 'done' && (
        <button className={'k-catch' + (lit ? ' lit' : '')} style={{ transform: `translate3d(${at.x * vw}px, ${at.y * vh}px, 0)` }} onPointerDown={grab} aria-label="Hvězda">
          <img src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} />
        </button>
      )}
      {phase === 'done' && <img className="k-camp-star" src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} style={{ left: '66%', top: '20%', height: '32vh' }} />}

      <div className="k-caravan quick" style={{ width: riderW, transform: `translate3d(${vw * 0.02 + (hits / GOAL) * (vw * 0.68 - riderW)}px, 0, 0)` }}>
        <Riders walking={walking} />
      </div>

      {phase === 'ready' && <Banner title="Chyťte hvězdu!" sub="Pokaždé se rozzáří jinde. Všichni na ni rychle ukažte a jeden ji ťukne." />}
      {phase === 'play' && hits < 2 && <Banner id="p" small title="Kde svítí hvězda?" />}
      {phase === 'done' && <Banner id="done" title="Našli jste cestu!" sub="Hvězda vede krále rovnou do Betléma." />}
      {phase === 'ready' && (
        <StartButton
          top="10vh"
          onClick={() => {
            setPhase('play')
            later(900, show)
          }}
        />
      )}
      {phase === 'play' && <Dots n={GOAL} at={hits} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
