import { useMemo, useState } from 'react'
import { sfx } from '../../audio/engine'
import { ksfx, treasureSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle, useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, Dots, FlyFrom, IMG, KINGS, NextButton, StartButton, useStation, wobble } from './common'

// Koruny: drahokamy se střídají v barevné řadě a děti určují, jaký následuje.
// V jedné koruně mají všechny kameny stejný tvar, takže rozhoduje jen barva.

const COLORS = ['cervena', 'modra', 'zelena', 'zluta', 'fialova'] as const
type Color = (typeof COLORS)[number]
const N = 8
const slotX = (i: number) => 0.093 + (i * 0.814) / (N - 1)
/** Kde je na které koruně zlatá obruč a poměr stran koruny. */
const CROWNS = [
  { y: 0.765, ar: 438 / 331 },
  { y: 0.775, ar: 463 / 328 },
  { y: 0.785, ar: 478 / 335 },
]
/** vzor (před mezerami se musí ukázat všechny barvy a začátek opakování), které kameny chybí, tvar kamene, kolik barev navíc je v nabídce */
const PLAN: { row: string; gaps: number[]; shape: string; extra: number }[] = [
  { row: 'ABABABAB', gaps: [5, 6, 7], shape: 'kolo', extra: 1 },
  { row: 'AABAABAA', gaps: [5, 6, 7], shape: 'ctverec', extra: 1 },
  { row: 'ABCABCAB', gaps: [5, 6, 7], shape: 'kapka', extra: 1 },
  { row: 'ABBCABBC', gaps: [5, 6, 7], shape: 'sestiuhelnik', extra: 1 },
  { row: 'ABACABAC', gaps: [5, 6, 7], shape: 'srdce', extra: 1 },
  { row: 'ABCDABCD', gaps: [5, 6, 7], shape: 'kolo', extra: 1 },
]
type Level = { row: Color[]; gaps: number[]; shape: string; options: Color[] }
function makeLevels(): Level[] {
  return PLAN.map(({ row, gaps, shape, extra }) => {
    const pal = shuffle([...COLORS])
    const used = new Set(row).size
    return { row: [...row].map((c) => pal['ABCD'.indexOf(c)]), gaps, shape, options: shuffle(pal.slice(0, used + extra)) }
  })
}
const gem = (shape: string, c: Color) => `${IMG}/koruny/barvy/${shape}-${c}.webp`

type Phase = 'ready' | 'play' | 'good' | 'done'

export default function Crowns({ onDone }: StationProps) {
  const levels = useMemo(makeLevels, [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [lv, setLv] = useState(0)
  const [filled, setFilled] = useState(0) // kolik mezer už je doplněných
  const [miss, setMiss] = useState(0)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(treasureSong, 0.4, [
    ...[1, 2, 3].map((i) => `${IMG}/koruny/k${i}.webp`),
    ...PLAN.flatMap((p) => COLORS.map((c) => gem(p.shape, c))),
    ...KINGS.map((k) => `${IMG}/${k.id}.webp`),
  ])
  const level = levels[lv]
  const cr = CROWNS[lv % 3]
  const king = KINGS[lv % 3]

  const CH = Math.min(vh * 0.54, (vw * 0.54) / cr.ar)
  const CW = CH * cr.ar
  const cx = vw * 0.56
  const top = vh * 0.17
  const J = CW * 0.106
  const O = Math.min(vh * 0.16, vw * 0.1)
  const ox = (i: number) => cx + (i - (level.options.length - 1) / 2) * O * 1.35
  const oy = vh * 0.845

  const start = (i: number) => {
    setLv(i)
    setMiss(0)
    setFilled(0)
    setPhase('play')
  }

  const pick = (c: Color, el: Element) => {
    if (phase !== 'play' || filled >= level.gaps.length) return
    if (c !== level.row[level.gaps[filled]]) {
      sfx.nope()
      wobble(el, 8)
      setMiss(miss + 1)
      return
    }
    sfx.pop(0.9 + filled * 0.1)
    later(500, () => sfx.sparkle())
    setMiss(0)
    setFilled(filled + 1)
    if (filled + 1 < level.gaps.length) return
    later(900, () => {
      setPhase('good')
      ksfx.fanfare()
    })
    later(3600, () => (lv + 1 < levels.length ? start(lv + 1) : setPhase('done')))
  }

  return (
    <div className="layer v-bg k-bg k-tent" style={{ backgroundImage: `url(${IMG}/bg-stan.webp)` }}>
      {phase !== 'ready' && phase !== 'done' && (
        <>
          <img key={king.id + lv} className="k-owner" src={`${IMG}/${king.id}.webp`} alt={king.name} draggable={false} />
          <div key={'c' + lv} className={'k-crown' + (phase === 'good' ? ' good' : '')} style={{ left: cx - CW / 2, top, width: CW, height: CH }}>
            <span className="k-crown-glow" />
            <img className="k-crown-img" src={`${IMG}/koruny/k${(lv % 3) + 1}.webp`} alt="" draggable={false} />
            {level.row.map((c, i) => {
              const box = { left: slotX(i) * CW - J / 2, top: cr.y * CH - J / 2, width: J, height: J }
              const g = level.gaps.indexOf(i)
              if (g < 0)
                return (
                  <div key={i} className="k-jewel" style={box}>
                    <img src={gem(level.shape, c)} alt="" draggable={false} />
                  </div>
                )
              if (g < filled) {
                const from = level.options.indexOf(c)
                return (
                  <FlyFrom key={i} className="k-jewel" style={box} dx={ox(from) - (cx - CW / 2 + slotX(i) * CW)} dy={oy - (top + cr.y * CH)} scale={O / J} ms={550}>
                    <img src={gem(level.shape, c)} alt="" draggable={false} />
                  </FlyFrom>
                )
              }
              return (
                <div key={i} className={'k-socket' + (g === filled && phase === 'play' ? ' now' : '')} style={box}>
                  <i />
                </div>
              )
            })}
          </div>
          {phase === 'play' &&
            level.options.map((c, i) => (
              <button
                key={lv + c}
                className={'k-gem' + (miss >= 2 && c === level.row[level.gaps[filled]] ? ' hint' : '')}
                style={{ left: ox(i) - O * 0.62, top: oy - O * 0.62, width: O * 1.24, height: O * 1.24 }}
                onClick={(e) => pick(c, e.currentTarget.firstElementChild!)}
                aria-label={c}
              >
                <img src={gem(level.shape, c)} alt="" draggable={false} />
              </button>
            ))}
        </>
      )}
      {phase === 'done' && (
        <div className="k-crown-row">
          {KINGS.map((k, i) => (
            <img key={k.id} src={`${IMG}/${k.id}.webp`} alt={k.name} draggable={false} style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
        </div>
      )}

      {phase === 'ready' && <Banner title="Královské koruny" sub="Drahokamy se v koruně pěkně střídají. Jenže cestou pár kamenů vypadlo. Jaká barva následuje?" />}
      {phase === 'play' && <Banner id={'p' + lv} small title="Jaký drahokam následuje?" />}
      {phase === 'good' && <Banner id={'g' + lv} small title={`${king.name} děkuje!`} />}
      {phase === 'done' && <Banner id="d" title="Koruny se zase třpytí!" sub="Teď můžou králové předstoupit před Ježíška." />}
      {phase === 'ready' && <StartButton onClick={() => start(0)} />}
      {phase !== 'ready' && phase !== 'done' && <Dots n={levels.length} at={lv} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
