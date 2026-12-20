import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { fortuneSong } from '../../audio/places'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle, useCover } from './cover'
import './zvyky.css'

// Lití olova: z naběračky se do vody vylije olovo a vynoří se tvar. Takhle vzniknou 4 tvary
// za sebou. Pak se obrazovka setmí a děti mají vybrat, jaké tvary to byly a v jakém pořadí.
// Celkem 5 kol.

const IMG = '/img/zvyky'
const BG_W = 1672
const BG_H = 941
/** Hladina vody v míse (v obrázku pozadí). */
const WATER = { x: 0.49, y: 0.6 }

export const FIGURES = [
  { id: 'srdce', name: 'srdíčko' },
  { id: 'lod', name: 'loďka' },
  { id: 'ptacek', name: 'ptáček' },
  { id: 'klic', name: 'klíček' },
  { id: 'hvezda', name: 'hvězda' },
  { id: 'podkova', name: 'podkova' },
  { id: 'rybka', name: 'rybka' },
  { id: 'domek', name: 'domeček' },
  { id: 'zvonek', name: 'zvoneček' },
  { id: 'stromek', name: 'stromeček' },
  { id: 'prsten', name: 'prstýnek' },
  { id: 'kocka', name: 'kočička' },
]
type Fig = (typeof FIGURES)[number]

const ROUNDS = 5
const PER_ROUND = 4
const CHOICES = 8

type Phase = 'ready' | 'pour' | 'remember' | 'pick' | 'good' | 'done'
/** Fáze jednoho lití: naběračka se nakloní → proud → syčení → tvar se vynoří → letí na místo. */
type Step = 'idle' | 'tilt' | 'stream' | 'hiss' | 'rise' | 'fly'

export default function Lead({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [round, setRound] = useState(0)
  const [seq, setSeq] = useState<Fig[]>([])
  const [shown, setShown] = useState(0) // kolik tvarů už je v okénkách
  const [step, setStep] = useState<Step>('idle')
  const [choices, setChoices] = useState<Fig[]>([])
  const [picked, setPicked] = useState(0)
  const [wrong, setWrong] = useState<{ id: string; n: number } | null>(null)
  const { vw, vh, map } = useCover(BG_W, BG_H)
  const timers = useRef<number[]>([])
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  useEffect(() => {
    preload([`${IMG}/naberacka.webp`, ...FIGURES.map((f) => `${IMG}/olovo/${f.id}.webp`)])
    setMusicVolume(0.3)
    music.play(fortuneSong)
    return () => {
      timers.current.forEach(clearTimeout)
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  const [wx, wy] = map(WATER.x, WATER.y)
  const slotSize = Math.min(vh * 0.17, vw * 0.11)
  const slotX = (i: number) => vw * 0.5 + (i - (PER_ROUND - 1) / 2) * slotSize * 1.35 - vw * 0.03
  const slotY = vh * 0.27

  const startRound = (r: number) => {
    const s = shuffle(FIGURES).slice(0, PER_ROUND)
    setRound(r)
    setSeq(s)
    setShown(0)
    setPicked(0)
    setPhase('pour')
    pourOne(0)
  }

  const pourOne = (i: number) => {
    setStep('tilt')
    later(420, () => setStep('stream'))
    later(760, () => {
      setStep('hiss')
      sfx.sizzle(1.3)
    })
    later(1100, () => {
      setStep('rise')
      sfx.bubble(0.8)
      sfx.sparkle()
    })
    later(2000, () => {
      setStep('fly')
      sfx.whoosh(0.4)
    })
    later(2600, () => {
      setShown(i + 1)
      setStep('idle')
      sfx.pop(1)
      if (i + 1 < PER_ROUND) later(250, () => pourOne(i + 1))
      else later(600, () => setPhase('remember'))
    })
  }

  // „Zapamatujte si…“ → setmí se a tvary se schovají → výběr
  useEffect(() => {
    if (phase !== 'remember') return
    later(2000, () => {
      sfx.whoosh(0.3)
      const correct = seq
      const others = shuffle(FIGURES.filter((f) => !correct.includes(f))).slice(0, CHOICES - PER_ROUND)
      setChoices(shuffle([...correct, ...others]))
      setPhase('pick')
    })
  }, [phase, seq])

  const choose = (f: Fig) => {
    if (phase !== 'pick') return
    if (seq[picked]?.id === f.id) {
      sfx.sparkle()
      const n = picked + 1
      setPicked(n)
      if (n === PER_ROUND) {
        later(500, () => {
          setPhase('good')
          sfx.cheer()
        })
        later(2500, () => {
          if (round + 1 >= ROUNDS) setPhase('done')
          else startRound(round + 1)
        })
      }
    } else if (!seq.slice(0, picked).some((s) => s.id === f.id)) {
      sfx.nope()
      setWrong({ id: f.id, n: Date.now() })
    }
  }

  const cur = seq[shown]
  // poloha právě litého tvaru: z hladiny nahoru nad mísu, pak do okénka
  const figStyle = (): CSSProperties => {
    const big = slotSize * 1.6
    if (step === 'fly')
      return { transform: `translate(${slotX(shown) - wx}px, ${slotY - (wy - vh * 0.2)}px) scale(${slotSize / big})`, opacity: 1 }
    if (step === 'rise') return { transform: `translate(0, 0) scale(1)`, opacity: 1 }
    return { transform: `translate(0, ${vh * 0.2}px) scale(0.15)`, opacity: 0 }
  }
  const dark = phase === 'pick' || phase === 'remember'
  const hideSlots = phase === 'pick'
  // naběračka: střed její misky (14 % / 62 % obrázku) nad hladinou, proud teče z levého okraje misky
  const ladleW = vw * 0.24
  const ladleH = ladleW * (813 / 1589)
  const cupX = wx + vw * 0.05
  const cupY = wy - vh * 0.2
  const lipX = cupX - ladleW * 0.1

  return (
    <div className="layer v-bg z-lead" style={{ backgroundImage: `url(${IMG}/olovo.webp)` }}>
      {/* naběračka s rozžhaveným olovem */}
      <div
        className={'z-ladle' + (step === 'tilt' || step === 'stream' || step === 'hiss' ? ' tilt' : '') + (phase === 'pour' ? ' in' : '')}
        style={{ left: cupX - ladleW * 0.14, top: cupY - ladleH * 0.62, width: ladleW }}
      >
        <img src={`${IMG}/naberacka.webp`} alt="" draggable={false} />
      </div>
      <div className={'z-stream' + (step === 'stream' ? ' on' : '')} style={{ left: lipX, top: cupY, height: wy - cupY }} />
      {step === 'hiss' && (
        <div className="z-hiss" style={{ left: lipX, top: wy }}>
          <span className="z-ring" />
          <i />
          <i />
          <i />
        </div>
      )}

      {/* právě vylitý tvar */}
      {phase === 'pour' && cur && (
        <div className="z-fig-fly" style={{ left: wx - slotSize * 0.8, top: wy - vh * 0.2 - slotSize * 0.8, width: slotSize * 1.6, height: slotSize * 1.6, ...figStyle() }}>
          <span className="z-fig-glow" />
          <img src={`${IMG}/olovo/${cur.id}.webp`} alt="" draggable={false} />
        </div>
      )}

      <div className={'z-dark' + (dark ? ' on' : '')} />

      {/* okénka s tvary */}
      {phase !== 'ready' && phase !== 'done' && (
        <div className="z-slots">
          {seq.map((f, i) => {
            const visible = hideSlots ? i < picked : i < shown || phase === 'good' || phase === 'remember'
            return (
              <div key={round + '-' + i} className={'z-slot-box' + (hideSlots && i === picked ? ' next' : '')} style={{ left: slotX(i) - slotSize / 2, top: slotY - slotSize / 2, width: slotSize, height: slotSize }}>
                <span className="z-slot-n">{i + 1}</span>
                {visible && <img className={hideSlots ? 'pop' : ''} src={`${IMG}/olovo/${f.id}.webp`} alt={f.name} draggable={false} />}
              </div>
            )
          })}
        </div>
      )}

      {phase === 'pick' && (
        <div className="z-choices" style={{ top: vh * 0.47 }}>
          {choices.map((f) => {
            const used = seq.slice(0, picked).some((s) => s.id === f.id)
            return (
              <button
                key={f.id + (wrong?.id === f.id ? wrong.n : '')}
                className={'z-choice' + (used ? ' used' : '') + (wrong?.id === f.id ? ' wrong' : '')}
                style={{ width: slotSize * 1.15, height: slotSize * 1.15 }}
                onClick={() => choose(f)}
              >
                <img src={`${IMG}/olovo/${f.id}.webp`} alt={f.name} draggable={false} />
              </button>
            )
          })}
        </div>
      )}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Lití olova</h1>
            <p className="subtitle">Dívejte se pozorně, jaké tvary se z olova vylijí – a v jakém pořadí!</p>
          </>
        )}
        {phase === 'pour' && <h1 className="title v-title z-small-title">Kolo {round + 1} z {ROUNDS} – dívejte se!</h1>}
        {phase === 'remember' && <h1 className="title v-title z-small-title">Zapamatujte si je…</h1>}
        {phase === 'pick' && <h1 className="title v-title z-small-title">Které tvary to byly? Jak šly za sebou?</h1>}
        {phase === 'good' && <h1 className="title v-title done-badge">Přesně tak!</h1>}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Výborně!</h1>
            <p className="subtitle">Máte paměť jako slon. Olovo vám věští samé štěstí!</p>
          </>
        )}
      </div>

      {phase !== 'ready' && phase !== 'done' && (
        <div className="v-route-dots">
          {Array.from({ length: ROUNDS }, (_, i) => (
            <i key={i} className={i < round ? 'done' : i === round ? 'on' : ''} />
          ))}
        </div>
      )}

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto' }} onClick={() => startRound(0)}>
            Lijeme!
          </button>
        </div>
      )}
      {phase === 'done' && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
