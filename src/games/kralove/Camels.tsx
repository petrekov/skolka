import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { caravanSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle, useCover } from '../zvyky/cover'
import { getKids } from '../zvyky/kids'
import { Banner, BG_H, BG_W, Dots, IMG, NextButton, Riders, StartButton, useStation, wobble } from './common'

// Velbloudí karavana: deky se v řadě pravidelně střídají a děti hádají, jakou má poslední velbloud.
// Kol je tolik, kolik je dětí. Vzory se opakují v jiných barvách, těžší už nejsou.

const COLOR = { C: 'cervena', M: 'modra', Z: 'zluta', G: 'zelena' } as const
type Blanket = keyof typeof COLOR
type Task = { row: string; miss: number; options: Blanket[] }

/** Vzory a kolik barev navíc je v nabídce. Tohle je nejvyšší obtížnost, kterou děti zvládnou. */
const SHAPES: [string, number][] = [
  ['ABABAB', 0],
  ['AABAAB', 1],
  ['ABCABC', 0],
  ['ABBABBA', 1],
  ['ABCABCA', 0],
]

function makeTasks(count: number): Task[] {
  const pattern = (shape: string, extra: number): Task => {
    // tvar vzoru „ABAB“ se pokaždé vybarví jinak
    const pal = shuffle(['C', 'M', 'Z', 'G'] as Blanket[])
    const row = [...shape].map((c) => pal['ABCD'.indexOf(c)]).join('')
    const used = [...new Set(row)] as Blanket[]
    const others = pal.filter((c) => !used.includes(c)).slice(0, extra)
    return { row, miss: row.length - 1, options: shuffle([...used, ...others]) }
  }
  // Nejdřív vzory postupně, pak pořád dokola v náhodném pořadí; stejný vzor ani stejná odpověď
  // nejdou hned po sobě. Chybí vždycky poslední, aby si děti mohly řadu nejdřív říct nahlas.
  const out: Task[] = []
  let bag: [string, number][] = [...SHAPES]
  let prev = ''
  while (out.length < count) {
    if (!bag.length) {
      do bag = shuffle(SHAPES)
      while (bag[0][0] === prev)
    }
    const [shape, extra] = bag.shift()!
    prev = shape
    const before = out[out.length - 1]
    let t: Task
    do t = pattern(shape, extra)
    while (before && t.row[t.miss] === before.row[before.miss])
    out.push(t)
  }
  return out
}

type Phase = 'ready' | 'come' | 'ask' | 'right' | 'leave' | 'done'
const COME = 2000

export default function Camels({ onDone }: StationProps) {
  const tasks = useMemo(() => makeTasks(getKids()), [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState<Blanket[]>([])
  const rowRef = useRef<HTMLDivElement>(null)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(caravanSong, 0.45, [...Object.values(COLOR), 'stin'].map((c) => `${IMG}/vel-${c}.webp`))
  const task = tasks[step]

  // příchod zleva a odchod doprava – jedna animace celé řady
  useLayoutEffect(() => {
    if (phase !== 'come' && phase !== 'leave') return
    const [from, to] = phase === 'come' ? [-window.innerWidth, 0] : [0, window.innerWidth * 1.05]
    rowRef.current?.animate([{ transform: `translate3d(${from}px,0,0)` }, { transform: `translate3d(${to}px,0,0)` }], { duration: COME, easing: 'cubic-bezier(0.3, 0, 0.5, 1)', fill: 'both' })
  }, [phase, step])

  const start = (i: number) => {
    setStep(i)
    setWrong([])
    setPhase('come')
    ksfx.steps(8)
    later(COME, () => setPhase('ask'))
  }
  const leave = () => {
    setPhase('leave')
    ksfx.steps(8)
    later(COME, () => (step + 1 < tasks.length ? start(step + 1) : setPhase('done')))
  }

  const answer = (v: Blanket, el: Element) => {
    if (phase !== 'ask' || wrong.includes(v)) return
    if (v !== task.row[task.miss]) {
      sfx.nope()
      wobble(el)
      setWrong([...wrong, v])
      return
    }
    setPhase('right')
    sfx.cheer()
    later(1600, leave)
  }

  const n = task.row.length
  const w = Math.min((vw * 0.88) / n, vh * 0.27)
  const showRow = phase !== 'ready' && phase !== 'done'

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-nebe.webp)` }}>
      {showRow && (
        <div ref={rowRef} key={step} className={'k-row' + (phase === 'come' || phase === 'leave' ? ' walk' : '')}>
          {[...task.row].map((c, i) => {
            const hidden = i === task.miss && phase !== 'right' && phase !== 'leave'
            return (
              <div key={i} className={'k-camel' + (hidden ? ' hidden' : '')} style={{ width: w, animationDelay: `${-i * 0.19}s` }}>
                <img src={`${IMG}/vel-${hidden ? 'stin' : COLOR[c as Blanket]}.webp`} alt="" draggable={false} />
                {hidden && <b className="k-ask">?</b>}
              </div>
            )
          })}
        </div>
      )}

      {(phase === 'ask' || phase === 'right') && (
        <div className={'k-options' + (phase === 'right' ? ' locked' : '')}>
          {task.options.map((o) => {
            const good = phase === 'right' && o === task.row[task.miss]
            const cls = (wrong.includes(o) ? ' wrong' : '') + (good ? ' good' : '')
            return (
              <button key={o} className={'k-pod' + cls} onClick={(e) => answer(o, e.currentTarget)} aria-label={COLOR[o]}>
                <img src={`${IMG}/vel-${COLOR[o]}.webp`} alt="" draggable={false} />
              </button>
            )
          })}
        </div>
      )}

      {!showRow && (
        <div className="k-caravan" style={{ width: Math.min(vw * 0.6, vh), left: '6vw' }}>
          <Riders walking={phase === 'done'} />
        </div>
      )}

      {phase === 'ready' && <Banner title="Velbloudí karavana" sub="Barevné deky velbloudů se pěkně střídají. Jakou má ten poslední?" />}
      {(phase === 'come' || phase === 'leave') && <Banner id="come" small title="Karavana jde pouští…" />}
      {phase === 'ask' && <Banner id={'ask' + step} small title="Jakou deku má poslední?" />}
      {phase === 'right' && <Banner id="right" title="Správně!" />}
      {phase === 'done' && <Banner id="done" title="Karavana je celá!" sub="Nikdo se neztratil. Jste opravdoví karavaníci." />}
      {phase === 'ready' && <StartButton top="-32vh" onClick={() => start(0)} />}
      {showRow && <Dots n={tasks.length} at={step} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
