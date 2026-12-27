import { useEffect, useState } from 'react'
import { sfx } from '../../audio/engine'
import { campSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, IMG, KINGS, NextButton, StartButton, useStation, wobble } from './common'

// Probuzení králů: králové spí ve stanech a celá třída je společně jemně volá.
// Deset hvězdiček se postupně rozsvítí (jedna za vteřinu) a králové se vzbudí a představí.

const TENT_X = [0.165, 0.5, 0.833]
const FLOOR = 0.635
const STARS = 10

type Phase = 'ready' | 'call' | 'wake' | 'done'

export default function Wake({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [lit, setLit] = useState(0)
  const [awake, setAwake] = useState(0)
  const { map, k, vw } = useCover(BG_W, BG_H)
  const later = useStation(campSong, 0.35, [
    ...KINGS.flatMap((x) => [`${IMG}/${x.id}-spi.webp`, `${IMG}/${x.id}.webp`, `${IMG}/veci/${x.gift}.webp`]),
    `${IMG}/veci/hvezda.webp`,
  ])

  // než se začne volat, občas někdo chrupne
  useEffect(() => {
    if (phase !== 'ready') return
    const iv = window.setInterval(() => ksfx.snore(), 3800)
    return () => clearInterval(iv)
  }, [phase])

  const call = () => {
    setPhase('call')
    for (let i = 1; i <= STARS; i++)
      later(i * 1000, () => {
        setLit(i)
        sfx.tick(0.9 + i * 0.05)
        // spáči se začínají vrtět
        if (i >= 4 && i % 2 === 0) document.querySelectorAll('.k-sleeper').forEach((el, j) => later(j * 130, () => wobble(el, 1 + i * 0.25)))
      })
    KINGS.forEach((_, i) =>
      later(STARS * 1000 + 700 + i * 1300, () => {
        setPhase('wake')
        setAwake(i + 1)
        ksfx.wake()
        sfx.sparkle()
      }),
    )
    later(STARS * 1000 + 700 + 3 * 1300 + 700, () => {
      setPhase('done')
      sfx.cheer()
    })
  }

  const px = (v: number) => v * k
  const stage = lit < 4 ? 'Potichoučku: Králové, vstávejte…' : lit < 7 ? 'Trochu víc: Králové, vstávejte!' : 'A ještě jednou, všichni spolu!'
  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-tabor.webp)` }}>
      {KINGS.map((king, i) => {
        const [x, floor] = map(TENT_X[i], FLOOR)
        if (awake > i) {
          const h = px(385)
          return (
            <div key={king.id}>
              <img className="k-king-up" src={`${IMG}/${king.id}.webp`} alt={king.name} draggable={false} style={{ height: h, left: x, top: floor + px(45) - h }} />
              <div className="k-card" style={{ left: Math.min(x, vw * 0.93 - px(210)), top: floor + px(56), width: px(420), borderColor: king.color }}>
                <img src={`${IMG}/veci/${king.gift}.webp`} alt="" draggable={false} />
                <p>
                  <b style={{ color: king.color }}>Já jsem {king.name}!</b>
                  Jdu {king.from} a nesu {king.carries}.
                </p>
              </div>
            </div>
          )
        }
        const w = px(330)
        const calm = lit < 4 ? 3 : lit < 8 ? 2 : 1
        return (
          <div key={king.id} className="k-sleeper" style={{ left: x - w / 2, top: floor - w * 0.48, width: w }}>
            <img src={`${IMG}/${king.id}-spi.webp`} alt="" draggable={false} />
            {['z', 'z', 'Z'].slice(0, calm).map((z, j) => (
              <span key={j} className="k-zzz" style={{ left: `${14 + j * 9}%`, top: `${-22 - j * 26}%`, fontSize: px(44 + j * 16), animationDelay: `${j * 0.35 + i * 0.5}s` }}>
                {z}
              </span>
            ))}
          </div>
        )
      })}

      {phase === 'call' && (
        <div className="k-timer">
          {Array.from({ length: STARS }, (_, i) => (
            <i key={i} className={i < lit ? 'on' : ''} />
          ))}
        </div>
      )}
      {phase === 'done' && <img className="k-camp-star" src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} />}

      {phase === 'ready' && <Banner title="Králové ještě spí" sub="Zavoláme na ně všichni společně, ale jemně, ať se neleknou." />}
      {phase === 'call' && <Banner id={stage} small title={stage} />}
      {phase === 'wake' && <Banner id="w" small title="Dobré ráno!" />}
      {phase === 'done' && <Banner id="done" title="Králové jsou vzhůru!" sub="A podívejte – hvězda zase svítí. Jdeme za ní!" />}
      {phase === 'ready' && <StartButton label="Voláme" top="52vh" onClick={call} />}
      {phase === 'done' && (
        <div className="k-small-next">
          <NextButton onClick={onDone} />
        </div>
      )}
    </div>
  )
}
