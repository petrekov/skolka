import { useMemo, useState } from 'react'
import { sfx } from '../../audio/engine'
import { treasureSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle } from '../zvyky/cover'
import { getKids } from '../zvyky/kids'
import { Banner, Dots, FlyFrom, IMG, KINGS, NextButton, StartButton, useStation, wobble } from './common'

// Co zmizelo?: hra pro celou třídu, až děti dary znají z Betléma. Všichni si prohlédnou poklady,
// zavřou oči, jeden zmizí a pak se hádá, který to byl. Kol je tolik, kolik je dětí.
// Nakonec se hádá, který král přinesl který dar.

type Thing = { id: string; src: string; title: string; say: string }
const v = (id: string) => `${IMG}/veci/${id}.webp`
const THINGS: Thing[] = [
  { id: 'zlato', src: v('zlato'), title: 'Zlato!', say: 'Vzácný dar pro opravdového krále.' },
  { id: 'kadidlo', src: v('kadidlo'), title: 'Kadidlo!', say: 'Když se zapálí, krásně voní.' },
  { id: 'myrha', src: v('myrha'), title: 'Myrha!', say: 'Vonná mast, která hojí rány.' },
  { id: 'hvezda', src: v('hvezda'), title: 'Hvězda!', say: 'Ukazuje králům cestu.' },
  { id: 'koruna', src: v('koruna'), title: 'Koruna!', say: 'Tu nosí každý král.' },
  { id: 'lucerna', src: v('lucerna'), title: 'Lucerna!', say: 'Svítí na cestu v noci.' },
  { id: 'mapa', src: v('mapa'), title: 'Mapa!', say: 'Podle ní se hledá cesta pouští.' },
  { id: 'velbloud', src: `${IMG}/vel-cervena.webp`, title: 'Velbloud!', say: 'Bez něj by králové daleko nedošli.' },
]
const NAME: Record<string, string> = { zlato: 'zlato', kadidlo: 'kadidlo', myrha: 'myrhu' }

/** Kolik pokladů je v prvních kolech; dál se střídá 3, 4 a 5. Víc než pět si jich děti nezapamatují. */
const COUNTS = [3, 3, 4, 4, 5]
type Round = { cards: Thing[]; gone: Thing }
function makeRounds(count: number): Round[] {
  let last = ''
  let bag: number[] = [...COUNTS]
  return Array.from({ length: count }, (_, i) => {
    if (!bag.length) bag = shuffle([3, 4, 5])
    const n = bag.shift()!
    // zpočátku jsou ve hře vždycky zlato, kadidlo a myrha, později cokoliv
    const cards = i < COUNTS.length ? shuffle([...THINGS.slice(0, 3), ...shuffle(THINGS.slice(3)).slice(0, n - 3)]) : shuffle(THINGS).slice(0, n)
    const gone = shuffle(cards.filter((t) => t.id !== last))[0]
    last = gone.id
    return { cards, gone }
  })
}

type Phase = 'ready' | 'look' | 'dark' | 'ask' | 'found' | 'who' | 'done'
const DARK = 3000

export default function Gifts({ onDone }: StationProps) {
  const rounds = useMemo(() => makeRounds(getKids()), [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [r, setR] = useState(0)
  const [say, setSay] = useState('')
  const quiz = useMemo(() => shuffle(KINGS), [])
  const [q, setQ] = useState(0)
  const [given, setGiven] = useState(false)
  const later = useStation(treasureSong, 0.3, [...THINGS.map((t) => t.src), ...KINGS.map((k) => `${IMG}/${k.id}.webp`)])
  const round = rounds[r]

  const close = () => {
    setPhase('dark')
    sfx.whoosh(0.5)
    later(DARK, () => {
      setPhase('ask')
      sfx.sparkle()
    })
  }
  const reveal = () => {
    if (phase !== 'ask') return
    setPhase('found')
    sfx.cheer()
  }
  const next = () => {
    if (r + 1 < rounds.length) {
      setR(r + 1)
      setPhase('look')
      sfx.pop(1)
    } else setPhase('who')
  }

  const giveTo = (i: number, el: Element) => {
    if (given) return
    if (KINGS[i].id !== quiz[q].id) {
      sfx.nope()
      wobble(el, 3)
      setSay(`${KINGS[i].name}: To není můj dar!`)
      return
    }
    setGiven(true)
    setSay('')
    sfx.cheer()
    later(2200, () => {
      if (q + 1 < quiz.length) {
        setQ(q + 1)
        setGiven(false)
      } else setPhase('done')
    })
  }

  const cur = quiz[q]
  const curAt = KINGS.findIndex((k) => k.id === cur.id)
  const cards = round.cards
  const n = cards.length
  const cols = n
  const showCards = phase !== 'who' && phase !== 'done'

  return (
    <div className="layer v-bg k-bg k-tent" style={{ backgroundImage: `url(${IMG}/bg-stan.webp)` }}>
      {showCards && (
        <div className={'k-cards' + (n <= 4 ? ' one' : ' five') + (phase === 'ready' ? ' wait' : '')} style={{ width: `calc(${cols} * var(--cw) + ${cols - 1} * 2.4vh)` }}>
          {cards.map((c) => {
            const gone = c.id === round.gone.id && (phase === 'ask' || phase === 'found')
            const face = !gone || phase === 'found'
            return (
              <button key={r + c.id} className={'k-pex' + (gone ? ' gap' : '')} onClick={gone ? reveal : undefined} aria-label={gone ? 'Co zmizelo?' : c.title}>
                <span key={face ? 'f' : 'b'} className={face ? 'face' : 'back'}>
                  {face && <img src={c.src} alt="" draggable={false} />}
                </span>
              </button>
            )
          })}
        </div>
      )}
      {phase === 'dark' && (
        <div className="k-dark">
          <h1 className="title v-title">Zavřete oči…</h1>
          <p className="subtitle">Nedívat se! Jeden poklad se právě schovává.</p>
        </div>
      )}

      {(phase === 'who' || phase === 'done') && (
        <>
          {KINGS.map((king, i) => (
            <button key={king.id} className={'k-who' + (given && i === curAt ? ' yes' : '')} style={{ left: `${17 + i * 24.5}%` }} onClick={(e) => phase === 'who' && giveTo(i, e.currentTarget.firstElementChild!)} aria-label={king.name}>
              <img src={`${IMG}/${king.id}.webp`} alt={king.name} draggable={false} />
              <b style={{ background: king.color }}>{king.name}</b>
            </button>
          ))}
          {phase === 'who' && (
            <div key={q} className="k-gift" style={{ boxShadow: `inset 0 0 0 0.9vmin ${cur.color}`, transform: given ? `translate(${(17 + curAt * 24.5 - 41.5) * 0.01 * window.innerWidth}px, ${window.innerHeight * 0.36}px) scale(0.62)` : undefined }}>
              <img src={`${IMG}/veci/${cur.gift}.webp`} alt="" draggable={false} />
            </div>
          )}
        </>
      )}
      {phase === 'done' && (
        <div className="k-gifts-done">
          {KINGS.map((k, i) => (
            <FlyFrom key={k.id} dx={0} dy={-300} ms={600 + i * 200} className="k-gift-mini" style={{ left: `${17 + i * 24.5}%` }}>
              <img src={`${IMG}/veci/${k.gift}.webp`} alt="" draggable={false} />
            </FlyFrom>
          ))}
        </div>
      )}

      {phase === 'ready' && <Banner title="Co zmizelo?" sub="Pamatujete si, co králové přivezli? Hrajeme všichni spolu!" />}
      {phase === 'look' && <Banner id={'l' + r} small title="Co tady vidíte?" sub="Všechno pojmenujte a dobře si to zapamatujte." />}
      {phase === 'ask' && <Banner id={'a' + r} small title="Co zmizelo?" sub="Zavolejte to všichni! Pak ťukněte na hvězdu." />}
      {phase === 'found' && <Banner id={'f' + r} small title={round.gone.title} sub={round.gone.say} />}
      {phase === 'who' && <Banner small id={'w' + q + given} title={given ? `Ano! ${cur.name} přinesl ${NAME[cur.gift]}.` : `Který král přinesl ${NAME[cur.gift]}?`} sub={say || undefined} />}
      {phase === 'done' && <Banner id="d" title="Máte skvělou paměť!" sub="Zlato, kadidlo a myrha. To byly dary pro Ježíška." />}

      {phase === 'ready' && <StartButton top="10vh" onClick={() => setPhase('look')} />}
      {phase === 'look' && <NextButton label="Zavřít oči" onClick={close} />}
      {phase === 'found' && <NextButton onClick={next} />}
      {showCards && phase !== 'ready' && <Dots n={rounds.length} at={r} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
