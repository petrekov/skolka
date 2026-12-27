import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { caravanSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle, useCover } from '../zvyky/cover'
import Pips from './Pips'
import { Banner, BG_H, BG_W, Dots, IMG, NextButton, Riders, StartButton, useStation, wobble } from './common'

// Velbloudí karavana: nejdřív děti velbloudy spočítají (odpovědi jsou puntíky, ne číslice), pak doplňují, jaká deka chybí v řadě.

const COLOR = { C: 'cervena', M: 'modra', Z: 'zluta', G: 'zelena' } as const
type Blanket = keyof typeof COLOR
type Task = { kind: 'count'; row: string; answer: number; options: number[] } | { kind: 'pattern'; row: string; miss: number; options: Blanket[] }

function makeTasks(): Task[] {
  const count = (n: number): Task => ({
    kind: 'count',
    row: Array.from({ length: n }, () => 'CMZG'[Math.floor(Math.random() * 4)]).join(''),
    answer: n,
    options: shuffle([n - 1, n, n + 1]),
  })
  const pattern = (shape: string, miss: number, extra: number): Task => {
    // tvar vzoru „ABAB“ se pokaždé vybarví jinak
    const pal = shuffle(['C', 'M', 'Z', 'G'] as Blanket[])
    const row = [...shape].map((c) => pal['ABCD'.indexOf(c)]).join('')
    const used = [...new Set(row)] as Blanket[]
    const others = pal.filter((c) => !used.includes(c)).slice(0, extra)
    return { kind: 'pattern', row, miss, options: shuffle([...used, ...others]) }
  }
  return [count(4), count(6), count(8), pattern('ABABAB', 5, 0), pattern('AABAAB', 5, 1), pattern('ABCABC', 5, 0), pattern('ABBABBA', 3, 1), pattern('ABCAABCA', 6, 1)]
}

type Phase = 'ready' | 'come' | 'ask' | 'right' | 'leave' | 'done'
const COME = 2600

export default function Camels({ onDone }: StationProps) {
  const tasks = useMemo(makeTasks, [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState<(number | string)[]>([])
  const [counted, setCounted] = useState(0)
  const rowRef = useRef<HTMLDivElement>(null)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(caravanSong, 0.45, Object.values(COLOR).map((c) => `${IMG}/vel-${c}.webp`))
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
    setCounted(0)
    setPhase('come')
    ksfx.steps(11)
    later(COME, () => setPhase('ask'))
  }
  const leave = () => {
    setPhase('leave')
    ksfx.steps(11)
    later(COME, () => (step + 1 < tasks.length ? start(step + 1) : setPhase('done')))
  }

  const answer = (v: number | string, el: Element) => {
    if (phase !== 'ask' || wrong.includes(v)) return
    const ok = task.kind === 'count' ? v === task.answer : v === task.row[task.miss]
    if (!ok) {
      sfx.nope()
      wobble(el)
      setWrong([...wrong, v])
      return
    }
    setPhase('right')
    if (task.kind === 'count') {
      // společně se přepočítají
      for (let i = 1; i <= task.answer; i++)
        later(i * 420, () => {
          setCounted(i)
          sfx.tick(0.8 + i * 0.07)
        })
      later(task.answer * 420 + 450, () => sfx.cheer())
      later(task.answer * 420 + 2100, leave)
    } else {
      sfx.cheer()
      later(2000, leave)
    }
  }

  const n = task.row.length
  const w = Math.min((vw * 0.88) / n, vh * 0.27)
  const showRow = phase !== 'ready' && phase !== 'done'

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-nebe.webp)` }}>
      {showRow && (
        <div ref={rowRef} key={step} className={'k-row' + (phase === 'come' || phase === 'leave' ? ' walk' : '')}>
          {[...task.row].map((c, i) => {
            const hidden = task.kind === 'pattern' && i === task.miss && phase !== 'right' && phase !== 'leave'
            return (
              <div key={i} className={'k-camel' + (hidden ? ' hidden' : '')} style={{ width: w, animationDelay: `${-i * 0.19}s` }}>
                <img src={`${IMG}/vel-${COLOR[c as Blanket]}.webp`} alt="" draggable={false} />
                {hidden && <b className="k-ask">?</b>}
                {counted > i && <i className="k-count" />}
              </div>
            )
          })}
        </div>
      )}

      {(phase === 'ask' || phase === 'right') && (
        <div className={'k-options' + (phase === 'right' ? ' locked' : '')}>
          {task.options.map((o) => {
            const good = phase === 'right' && (task.kind === 'count' ? o === task.answer : o === task.row[task.miss])
            const cls = (wrong.includes(o) ? ' wrong' : '') + (good ? ' good' : '')
            return task.kind === 'count' ? (
              <button key={o} className={'k-num' + cls} onClick={(e) => answer(o, e.currentTarget)}>
                <Pips n={o as number} />
              </button>
            ) : (
              <button key={o} className={'k-pod' + cls} onClick={(e) => answer(o, e.currentTarget)} aria-label={COLOR[o as Blanket]}>
                <img src={`${IMG}/vel-${COLOR[o as Blanket]}.webp`} alt="" draggable={false} />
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

      {phase === 'ready' && <Banner title="Velbloudí karavana" sub="Králové nejedou sami. Kolik velbloudů jde s nimi? A jaké mají deky?" />}
      {(phase === 'come' || phase === 'leave') && <Banner id="come" small title="Karavana jde pouští…" />}
      {phase === 'ask' && <Banner id={'ask' + step} title={task.kind === 'count' ? 'Kolik je velbloudů?' : 'Jaká deka tu chybí?'} />}
      {phase === 'right' && <Banner id="right" title={task.kind === 'count' ? 'Spočítáme je spolu!' : 'Správně!'} />}
      {phase === 'done' && <Banner id="done" title="Karavana je celá!" sub="Nikdo se neztratil. Počítáte jako opravdoví karavaníci." />}
      {phase === 'ready' && <StartButton top="-32vh" onClick={() => start(0)} />}
      {showRow && <Dots n={tasks.length} at={step} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
