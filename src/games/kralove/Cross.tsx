import { useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { ksfx, sneakSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle, useCover } from '../zvyky/cover'
import Tale, { type Page } from './Tale'
import { Banner, BG_H, BG_W, Dots, IMG, NextButton, Riders, StartButton, useStation } from './common'

// Jinou cestou: nejdřív vyprávění, kdo byl Herodes a proč se mu králové vyhýbají (cestou domů,
// jako v Bibli). Pak hra: Herodovi vojáci na chvilku vykouknou zpoza dun, děti si zapamatují,
// kde stojí, a pošlou karavanu tou cestou, kde nikdo nehlídá.

const PEAK = [
  { x: 0.152, y: 0.262 },
  { x: 0.503, y: 0.222 },
  { x: 0.846, y: 0.26 },
]
/** Kudy karavana jede (body v obrázku pozadí) a jak se zmenšuje. */
const START = { x: 0.5, y: 0.79, s: 1 }
const PATHS = [
  [START, { x: 0.43, y: 0.62, s: 0.66 }, { x: 0.26, y: 0.52, s: 0.45 }, { x: 0.09, y: 0.455, s: 0.32 }, { x: 0.075, y: 0.425, s: 0.26 }],
  [START, { x: 0.5, y: 0.66, s: 0.66 }, { x: 0.5, y: 0.52, s: 0.42 }, { x: 0.5, y: 0.45, s: 0.3 }, { x: 0.5, y: 0.41, s: 0.22 }],
  [START, { x: 0.57, y: 0.62, s: 0.66 }, { x: 0.74, y: 0.52, s: 0.45 }, { x: 0.915, y: 0.455, s: 0.32 }, { x: 0.93, y: 0.425, s: 0.26 }],
]
const ROUNDS = 6
const RIDE = 3000

const PAGES: Page[] = [
  {
    bg: `${IMG}/bg-palac.webp`,
    title: 'Král Herodes',
    text: 'V zemi, kde se Ježíšek narodil, vládl král Herodes. Měl velký palác, spoustu vojáků a spoustu zlata. Ale nebyl to hodný král. Nikoho neměl rád a pořád se bál, že ho někdo připraví o korunu.',
    art: <img className="k-t-herod" src={`${IMG}/postavy/herodes.webp`} alt="Král Herodes" draggable={false} />,
    voice: 'kralove-herodes-1',
  },
  {
    bg: `${IMG}/bg-palac.webp`,
    title: 'Herodes lže',
    text: 'Když uslyšel, že se narodil nový král, rozzlobil se. Třem králům ale řekl: „Až to miminko najdete, přijďte mi povědět, kde je. Taky se mu chci poklonit.“ Nebyla to pravda! Chtěl Ježíškovi ublížit.',
    art: <img className="k-t-herod angry" src={`${IMG}/postavy/herodes-zly.webp`} alt="Rozzlobený Herodes" draggable={false} />,
    voice: 'kralove-herodes-2',
  },
  {
    bg: `${IMG}/bg-tabor.webp`,
    title: 'Sen',
    text: 'V noci se králům zdál zvláštní sen. Někdo jim v něm řekl: „Nevracejte se k Herodovi! Nic mu neříkejte a jděte domů jinou cestou.“ A králové poslechli, aby bylo miminko v bezpečí.',
    art: (
      <div className="k-t-sleep">
        {['kaspar', 'melichar', 'baltazar'].map((k) => (
          <img key={k} src={`${IMG}/${k}-spi.webp`} alt="" draggable={false} />
        ))}
      </div>
    ),
    voice: 'kralove-herodes-3',
  },
]

type Phase = 'tale' | 'ready' | 'show' | 'pick' | 'ride' | 'done'

export default function Cross({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('tale')
  const [round, setRound] = useState(0)
  const [free, setFree] = useState(1)
  const [up, setUp] = useState<number[]>([])
  const [wrong, setWrong] = useState<number[]>([])
  const [caught, setCaught] = useState(false)
  const [way, setWay] = useState(1)
  const rider = useRef<HTMLDivElement>(null)
  const lastFree = useRef(-1)
  const { map, k } = useCover(BG_W, BG_H)
  const later = useStation(sneakSong, 0.45, [`${IMG}/duny.webp`, `${IMG}/bg-palac.webp`, ...['vojak', 'herodes', 'herodes-zly'].map((x) => `${IMG}/postavy/${x}.webp`)])

  const start = (r: number) => {
    // volná cesta není dvakrát za sebou stejná
    const f = shuffle([0, 1, 2].filter((i) => i !== lastFree.current))[0]
    lastFree.current = f
    const guards = shuffle([0, 1, 2].filter((i) => i !== f))
    rider.current?.getAnimations().forEach((a) => a.cancel())
    setRound(r)
    setFree(f)
    setWrong([])
    setCaught(false)
    setPhase('show')
    let t = 1300
    if (r < 2) {
      // ze začátku vykouknou oba naráz
      later(t, () => {
        setUp(guards)
        ksfx.guard()
      })
      t += r === 0 ? 2400 : 1800
      later(t, () => setUp([]))
    } else {
      // pak jeden po druhém a čím dál rychleji
      const len = [0, 0, 1400, 1150, 950, 800][r]
      guards.forEach((g) => {
        later(t, () => {
          setUp([g])
          ksfx.guard()
        })
        t += len
        later(t, () => setUp([]))
        t += 550
      })
    }
    later(t + 400, () => setPhase('pick'))
  }

  const go = (i: number) => {
    if (phase !== 'pick' || caught || wrong.includes(i)) return
    if (i !== free) {
      setWrong([...wrong, i])
      setUp([i])
      setCaught(true)
      ksfx.guard()
      later(300, () => sfx.boing())
      later(2000, () => {
        setUp([])
        setCaught(false)
      })
      return
    }
    setPhase('ride')
    setWay(i)
    sfx.sparkle()
    ksfx.steps(12)
    const [x0, y0] = map(START.x, START.y)
    rider.current?.animate(
      PATHS[i].map((p, j) => {
        const [x, y] = map(p.x, p.y)
        return { transform: `translate3d(${x - x0}px, ${y - y0}px, 0) scale(${p.s})`, opacity: j === PATHS[i].length - 1 ? 0 : 1, offset: [0, 0.34, 0.66, 0.92, 1][j] }
      }),
      { duration: RIDE, easing: 'linear', fill: 'both' },
    )
    later(RIDE - 200, () => sfx.cheer())
    later(RIDE + 1300, () => (round + 1 < ROUNDS ? start(round + 1) : setPhase('done')))
  }

  const [sx, sy] = map(START.x, START.y)
  const rw = 430 * k
  const gw = 178 * k
  const [fx, fy] = map(0, 141 / BG_H)

  if (phase === 'tale') return <Tale pages={PAGES} last="Pomůžeme jim" onEnd={() => setPhase('ready')} />

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-krizovatka.webp)` }}>
      {PEAK.map((p, i) => {
        const [x, y] = map(p.x, p.y)
        return (
          <img
            key={i}
            className={'k-guard' + (up.includes(i) ? ' up' : '')}
            src={`${IMG}/postavy/vojak.webp`}
            alt=""
            draggable={false}
            style={{ width: gw, left: x - gw / 2, top: y - gw * 0.82 }}
          />
        )
      })}
      <img className="k-dunes" src={`${IMG}/duny.webp`} alt="" draggable={false} style={{ left: fx, top: fy, width: BG_W * k, height: 273 * k }} />

      {phase === 'done' ? (
        <div key="end" className="k-mini" style={{ width: rw * 1.5, left: sx - rw * 0.75, top: sy - rw * 0.55 }}>
          <Riders walking />
        </div>
      ) : (
        <div key="ride" ref={rider} className="k-mini" style={{ width: rw, left: sx - rw / 2, top: sy - rw * 0.45 }}>
          <div style={{ transform: way === 0 && phase === 'ride' ? 'scaleX(-1)' : undefined }}>
            <Riders walking={phase === 'ride'} />
          </div>
        </div>
      )}

      {caught && <img className="k-herod-pop" src={`${IMG}/postavy/herodes-zly.webp`} alt="Herodes se zlobí" draggable={false} />}

      {phase === 'pick' &&
        PATHS.map((p, i) => {
          const [x, y] = map(p[3].x, p[3].y)
          return (
            <button key={i} className={'k-way' + (wrong.includes(i) ? ' wrong' : '')} style={{ left: `${i * 32}%`, width: '32%' }} onClick={() => go(i)} aria-label={['Doleva', 'Rovně', 'Doprava'][i]}>
              {!wrong.includes(i) && !caught && <i style={{ left: x - ((i * 32) / 100) * window.innerWidth, top: y - window.innerHeight * 0.12 }} />}
            </button>
          )
        })}

      {phase === 'ready' && <Banner bottom title="Jinou cestou" sub="Cesty hlídají Herodovi vojáci. Dívejte se dobře, za kterou dunou nikdo není!" />}
      {phase === 'show' && <Banner bottom small id={'s' + round} title="Kdo to tam vykukuje?" />}
      {phase === 'pick' && <Banner bottom small id={caught ? 'c' : 'p'} title={caught ? 'Pozor, voják!' : 'Kudy mají králové jet?'} />}
      {phase === 'ride' && <Banner bottom small id="r" title="Potichu, po špičkách…" />}
      {phase === 'done' && <Banner id="d" title="Nikdo nás neviděl!" sub="Králové jedou bezpečně domů a miminku se nic nestane." />}
      {phase === 'ready' && <StartButton top="0" onClick={() => start(0)} />}
      {phase !== 'ready' && phase !== 'done' && <Dots n={ROUNDS} at={round} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
