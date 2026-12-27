import { useEffect, useState } from 'react'
import { sfx } from '../../audio/engine'
import { campSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, IMG, KINGS, NextButton, useStation, wobble } from './common'

// Probuzení králů: tři králové spí ve stanech. Děti na ně ťukají, až se vzbudí,
// a každý král se představí – kdo je, odkud jde a co nese.

const TENT_X = [0.165, 0.5, 0.833]
const FLOOR = 0.635
const NEED = 4 // kolik ťuknutí krále probudí

export default function Wake({ onDone }: StationProps) {
  const [taps, setTaps] = useState([0, 0, 0])
  const [done, setDone] = useState(false)
  const { map, k, vw } = useCover(BG_W, BG_H)
  const later = useStation(campSong, 0.35, [
    ...KINGS.flatMap((x) => [`${IMG}/${x.id}-spi.webp`, `${IMG}/${x.id}.webp`, `${IMG}/veci/${x.gift}.webp`]),
    `${IMG}/veci/hvezda.webp`,
  ])
  const awake = taps.filter((t) => t >= NEED).length

  // dokud někdo spí, občas chrupne
  const sleeping = awake < 3
  useEffect(() => {
    if (!sleeping) return
    const iv = window.setInterval(() => ksfx.snore(), 3600)
    return () => clearInterval(iv)
  }, [sleeping])

  const tap = (i: number, el: Element) => {
    if (taps[i] >= NEED) return
    const n = taps[i] + 1
    setTaps(taps.map((t, j) => (j === i ? n : t)))
    if (n < NEED) {
      wobble(el, 2 + n * 1.5)
      sfx.pop(0.7 + n * 0.12)
      return
    }
    ksfx.wake()
    sfx.sparkle()
    if (awake + 1 === 3)
      later(2600, () => {
        setDone(true)
        sfx.cheer()
      })
  }

  const px = (v: number) => v * k
  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-tabor.webp)` }}>
      {KINGS.map((king, i) => {
        const up = taps[i] >= NEED
        const [x, floor] = map(TENT_X[i], FLOOR)
        if (up) {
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
        return (
          <button key={king.id} className="k-sleeper" style={{ left: x - w / 2, top: floor - w * 0.48, width: w }} onClick={(e) => tap(i, e.currentTarget)} aria-label={`Vzbudit krále ${king.name}`}>
            <img src={`${IMG}/${king.id}-spi.webp`} alt="" draggable={false} />
            {['z', 'z', 'Z'].slice(0, NEED - 1 - taps[i]).map((z, j) => (
              <span key={j} className="k-zzz" style={{ left: `${14 + j * 9}%`, top: `${-22 - j * 26}%`, fontSize: px(44 + j * 16), animationDelay: `${j * 0.35 + i * 0.5}s` }}>
                {z}
              </span>
            ))}
          </button>
        )
      })}

      {done && <img className="k-camp-star" src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} />}

      {done ? (
        <Banner id="done" title="Králové jsou vzhůru!" sub="A podívejte – na nebi svítí nová hvězda. Půjdeme za ní!" />
      ) : (
        <Banner id="play" title="Vzbuďte tři krále!" sub="Spí jako dudci. Ťukejte na ně, dokud se neprobudí." />
      )}
      {done && (
        <div className="k-small-next">
          <NextButton onClick={onDone} />
        </div>
      )}
    </div>
  )
}
