import { useMemo, useState } from 'react'
import { sfx } from '../../audio/engine'
import { ksfx, treasureSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle, useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, Dots, FlyFrom, IMG, KINGS, NextButton, StartButton, useStation, wobble } from './common'

// Koruny: každému králi vypadaly drahokamy ze sváteční koruny.
//  1. Kašpar   – v koruně zbyly důlky, kámen se pozná podle tvaru
//  2. Melichar – souměrná koruna, druhá půlka je jako zrcadlo
//  3. Baltazar – koruna se nejdřív ukáže celá a děti si ji pamatují

const JEWELS = ['kolo', 'ctverec', 'trojuhelnik', 'hvezda', 'srdce', 'sestiuhelnik', 'kapka', 'kosoctverec']
const SLOT_X = [0.135, 0.317, 0.5, 0.683, 0.865]
const CROWNS = [
  { y: 0.765, ar: 438 / 331 },
  { y: 0.775, ar: 463 / 328 },
  { y: 0.785, ar: 478 / 335 },
]
type Kind = 'shape' | 'mirror' | 'memory'
type Level = { kind: Kind; row: string[]; given: number; options: string[] }
const ASK: Record<Kind, [string, string]> = {
  shape: ['Který kámen sem patří?', 'Poznáte ho podle důlku.'],
  mirror: ['Obě strany mají být stejné', 'Jako v zrcadle!'],
  memory: ['Který kámen tu byl?', 'Vzpomenete si?'],
}

function makeLevels(): Level[] {
  const pick = (n: number) => shuffle(JEWELS).slice(0, n)
  const opts = (need: string[], n: number) => shuffle([...need, ...shuffle(JEWELS.filter((j) => !need.includes(j))).slice(0, n - need.length)])
  const a = pick(5)
  const m = pick(3)
  const c = pick(5)
  return [
    { kind: 'shape', row: a, given: 0, options: opts(a, 6) },
    { kind: 'mirror', row: [m[0], m[1], m[2], m[1], m[0]], given: 3, options: opts([m[0], m[1]], 5) },
    { kind: 'memory', row: c, given: 0, options: opts(c, 6) },
  ]
}

type Phase = 'ready' | 'look' | 'play' | 'good' | 'done'

export default function Crowns({ onDone }: StationProps) {
  const levels = useMemo(makeLevels, [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [lv, setLv] = useState(0)
  const [filled, setFilled] = useState(0)
  const [miss, setMiss] = useState(0) // kolikrát vedle u tohoto důlku (pak se ukáže nápověda)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(treasureSong, 0.4, [
    ...[1, 2, 3].map((i) => `${IMG}/koruny/k${i}.webp`),
    ...JEWELS.flatMap((j) => [`${IMG}/koruny/${j}.webp`, `${IMG}/koruny/stin-${j}.webp`]),
    ...KINGS.map((k) => `${IMG}/${k.id}.webp`),
  ])
  const level = levels[lv]
  const cr = CROWNS[lv]
  const king = KINGS[lv]

  const CH = Math.min(vh * 0.5, (vw * 0.5) / cr.ar)
  const CW = CH * cr.ar
  const cx = vw * 0.55
  const top = vh * 0.2
  const J = CW * 0.15
  const jx = (i: number) => cx - CW / 2 + SLOT_X[i] * CW
  const jy = top + cr.y * CH
  const O = Math.min(vh * 0.14, vw * 0.09)
  const ox = (i: number) => cx + (i - (level.options.length - 1) / 2) * O * 1.3
  const oy = vh * 0.84

  const start = (i: number) => {
    setLv(i)
    setMiss(0)
    if (levels[i].kind === 'memory') {
      setFilled(5)
      setPhase('look')
      later(4500, () => {
        sfx.whoosh(0.6)
        setFilled(0)
        setPhase('play')
      })
    } else {
      setFilled(levels[i].given)
      setPhase('play')
    }
  }

  const pick = (id: string, el: Element) => {
    if (phase !== 'play') return
    if (id !== level.row[filled]) {
      sfx.nope()
      wobble(el, 8)
      setMiss(miss + 1)
      return
    }
    sfx.pop(0.9 + filled * 0.1)
    later(550, () => sfx.sparkle())
    setMiss(0)
    setFilled(filled + 1)
    if (filled + 1 < level.row.length) return
    later(900, () => {
      setPhase('good')
      ksfx.fanfare()
    })
    later(4000, () => (lv + 1 < levels.length ? start(lv + 1) : setPhase('done')))
  }

  const used = level.kind === 'mirror' ? level.row.slice(level.given, filled) : phase === 'look' ? [] : level.row.slice(0, filled)
  const hint = level.kind === 'shape' || miss >= 2

  return (
    <div className="layer v-bg k-bg k-tent" style={{ backgroundImage: `url(${IMG}/bg-stan.webp)` }}>
      {phase !== 'ready' && phase !== 'done' && (
        <>
          <img key={king.id} className="k-owner" src={`${IMG}/${king.id}.webp`} alt={king.name} draggable={false} />
          <div key={'c' + lv} className={'k-crown' + (phase === 'good' ? ' good' : '')} style={{ left: cx - CW / 2, top, width: CW, height: CH }}>
            <span className="k-crown-glow" />
            <img className="k-crown-img" src={`${IMG}/koruny/k${lv + 1}.webp`} alt="" draggable={false} />
            {level.row.map((id, i) => {
              const box = { left: SLOT_X[i] * CW - J / 2, top: cr.y * CH - J / 2, width: J, height: J }
              if (i < filled) {
                const from = level.options.indexOf(id)
                const flown = i >= level.given && phase !== 'look' && from >= 0
                return (
                  <FlyFrom key={i + (phase === 'look' ? 'l' : 'p')} className="k-jewel" style={box} dx={flown ? ox(from) - jx(i) : 0} dy={flown ? oy - jy : 0} scale={flown ? O / J : 1} ms={flown ? 600 : 1}>
                    <img src={`${IMG}/koruny/${id}.webp`} alt="" draggable={false} />
                  </FlyFrom>
                )
              }
              const now = i === filled && phase === 'play'
              return (
                <div key={i} className={'k-socket' + (now ? ' now' : '')} style={box}>
                  {level.kind === 'shape' || (now && hint) ? <img src={`${IMG}/koruny/stin-${id}.webp`} alt="" draggable={false} /> : <i />}
                </div>
              )
            })}
          </div>
          {(phase === 'play' || phase === 'good') &&
            level.options.map((id, i) =>
              used.includes(id) || phase === 'good' ? null : (
                <button key={lv + id} className="k-gem" style={{ left: ox(i) - O * 0.6, top: oy - O * 0.6, width: O * 1.2, height: O * 1.2, animationDelay: `${i * 0.08}s` }} onClick={(e) => pick(id, e.currentTarget.firstElementChild!)} aria-label={id}>
                  <img src={`${IMG}/koruny/${id}.webp`} alt="" draggable={false} />
                </button>
              ),
            )}
        </>
      )}
      {phase === 'done' && (
        <div className="k-crown-row">
          {KINGS.map((k, i) => (
            <img key={k.id} src={`${IMG}/${k.id}.webp`} alt={k.name} draggable={false} style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
        </div>
      )}

      {phase === 'ready' && <Banner title="Královské koruny" sub="Na hrbaté cestě vypadaly ze svátečních korun všechny drahokamy. Pomůžete je vrátit?" />}
      {phase === 'look' && <Banner id="l" small title="Dobře si korunu prohlédněte…" sub="Za chvilku kameny vypadnou!" />}
      {phase === 'play' && <Banner id={'p' + lv} small title={ASK[level.kind][0]} sub={ASK[level.kind][1]} />}
      {phase === 'good' && <Banner id={'g' + lv} title={`${king.name} děkuje!`} />}
      {phase === 'done' && <Banner id="d" title="Koruny se zase třpytí!" sub="Teď můžou králové předstoupit před Ježíška." />}
      {phase === 'ready' && <StartButton onClick={() => start(0)} />}
      {phase !== 'ready' && phase !== 'done' && <Dots n={3} at={lv} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
