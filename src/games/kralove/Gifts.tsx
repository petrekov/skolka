import { useMemo, useState } from 'react'
import { sfx } from '../../audio/engine'
import { treasureSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { shuffle } from '../zvyky/cover'
import { Banner, FlyFrom, IMG, KINGS, NextButton, StartButton, useStation, wobble } from './common'

// Dary: pexeso pro celou třídu (šest dvojic) a pak otázka, který král nese který dar.

const THINGS: { id: string; title: string; say: string }[] = [
  { id: 'zlato', title: 'Zlato!', say: 'Lesklý dar pro krále.' },
  { id: 'kadidlo', title: 'Kadidlo!', say: 'Když se zapálí, krásně voní.' },
  { id: 'myrha', title: 'Myrha!', say: 'Vzácná vonná mast, která hojí.' },
  { id: 'hvezda', title: 'Hvězda!', say: 'Ukazuje králům cestu.' },
  { id: 'koruna', title: 'Koruna!', say: 'Tu nosí každý král.' },
  { id: 'lucerna', title: 'Lucerna!', say: 'Svítí na cestu v noci.' },
]
const NAME: Record<string, string> = { zlato: 'zlato', kadidlo: 'kadidlo', myrha: 'myrhu' }

type Phase = 'ready' | 'play' | 'who' | 'done'

export default function Gifts({ onDone }: StationProps) {
  const cards = useMemo(() => shuffle([...THINGS, ...THINGS].map((t, i) => ({ ...t, key: i }))), [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<string[]>([])
  const [say, setSay] = useState('')
  const quiz = useMemo(() => shuffle(KINGS), [])
  const [q, setQ] = useState(0)
  const [given, setGiven] = useState(false)
  const later = useStation(treasureSong, 0.4, [...THINGS.map((t) => `${IMG}/veci/${t.id}.webp`), ...KINGS.map((k) => `${IMG}/${k.id}.webp`)])

  const flip = (i: number) => {
    if (phase !== 'play' || open.length === 2 || open.includes(i) || found.includes(cards[i].id)) return
    sfx.pop(1.1)
    const o = [...open, i]
    setOpen(o)
    if (o.length < 2) return
    const [a, b] = o.map((x) => cards[x])
    if (a.id === b.id) {
      later(450, () => {
        sfx.sparkle()
        const f = [...found, a.id]
        setFound(f)
        setOpen([])
        setSay(a.say)
        if (f.length === THINGS.length) {
          later(700, () => sfx.cheer())
          later(2800, () => {
            setSay('')
            setPhase('who')
          })
        }
      })
    } else {
      setSay('')
      later(1500, () => {
        setOpen([])
        sfx.whoosh(0.2)
      })
    }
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

  return (
    <div className="layer v-bg k-bg k-tent" style={{ backgroundImage: `url(${IMG}/bg-stan.webp)` }}>
      {(phase === 'ready' || phase === 'play') && (
        <div className={'k-cards' + (phase === 'ready' ? ' wait' : '')}>
          {cards.map((c, i) => {
            const isFound = found.includes(c.id)
            const face = open.includes(i) || isFound
            return (
              <button key={c.key} className={'k-pex' + (isFound ? ' found' : '')} onClick={() => flip(i)} aria-label="Kartička">
                {/* otočení = zúžit a zase roztáhnout (levnější než 3D) */}
                <span key={face ? 'f' : 'b'} className={face ? 'face' : 'back'}>
                  {face && <img src={`${IMG}/veci/${c.id}.webp`} alt="" draggable={false} />}
                </span>
              </button>
            )
          })}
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

      {phase === 'ready' && <Banner title="Dary pro Ježíška" sub="Najděte dvojice. Co všechno si králové vezou?" />}
      {phase === 'play' && <Banner small id={say || 'p'} title={THINGS.find((t) => t.say === say)?.title ?? 'Najděte dva stejné obrázky'} sub={say || undefined} />}
      {phase === 'who' && <Banner small id={'w' + q + given} title={given ? `Ano! ${cur.name} nese ${NAME[cur.gift]}.` : `Který král nese ${NAME[cur.gift]}?`} sub={say || undefined} />}
      {phase === 'done' && <Banner id="d" title="Všechny dary máme!" sub="Zlato, kadidlo a myrha. Můžeme jet dál." />}
      {phase === 'ready' && <StartButton top="10vh" onClick={() => setPhase('play')} />}
      {phase === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
