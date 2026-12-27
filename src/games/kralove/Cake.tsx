import { useMemo, useState, type CSSProperties } from 'react'
import { sfx } from '../../audio/engine'
import { homeSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { getKids } from '../zvyky/kids'
import { Banner, BG_H, BG_W, FlyFrom, IMG, NextButton, StartButton, useStation } from './common'

// Tříkrálový koláč: tolik dílků, kolik je dětí. V jednom je schovaná mandle –
// kdo ji najde, je dnes král.

type Phase = 'ready' | 'choose' | 'peek' | 'empty' | 'king'

/** Výřez dílku: jen tak velký obdélník, do kterého se dílek vejde (šetří paměť grafiky). */
function wedge(i: number, n: number, D: number) {
  const R = D / 2
  const a0 = (i / n) * Math.PI * 2 - Math.PI / 2
  const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2
  const steps = Math.max(2, Math.ceil((a1 - a0) / 0.12))
  const pts: [number, number][] = [[R, R]]
  for (let s = 0; s <= steps; s++) {
    const a = a0 + ((a1 - a0) * s) / steps
    pts.push([R + Math.cos(a) * R, R + Math.sin(a) * R])
  }
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  const w = Math.max(...xs) - x
  const h = Math.max(...ys) - y
  const mid = (a0 + a1) / 2
  const style: CSSProperties = {
    width: w,
    height: h,
    clipPath: `polygon(${pts.map(([px, py]) => `${(px - x).toFixed(1)}px ${(py - y).toFixed(1)}px`).join(',')})`,
    backgroundImage: `url(${IMG}/kolac/kolac.webp)`,
    backgroundSize: `${D}px ${D}px`,
    backgroundPosition: `${-x}px ${-y}px`,
  }
  return { x, y, w, h, mid, style }
}

export default function Cake({ onDone }: StationProps) {
  const n = useMemo(() => Math.max(4, getKids()), [])
  // mandle je předem schovaná v jednom dílku a všechny dílky mají úplně stejnou šanci:
  // najít ji může první dítě, poslední i kdokoliv mezi nimi
  const lucky = useMemo(() => Math.floor(Math.random() * n), [n])
  const [phase, setPhase] = useState<Phase>('ready')
  const [taken, setTaken] = useState<number[]>([])
  const [crowned, setCrowned] = useState(false)
  const { vw, vh } = useCover(BG_W, BG_H)
  const later = useStation(homeSong, 0.4, ['kolac', 'talir', 'mandle', 'koruna'].map((x) => `${IMG}/kolac/${x}.webp`))

  const D = Math.min(vh * 0.62, vw * 0.4)
  const cx = vw * 0.31
  const cy = vh * 0.59
  const px = vw * 0.735
  const py = vh * 0.6
  const P = Math.min(vh * 0.52, vw * 0.32)
  const wedges = useMemo(() => Array.from({ length: n }, (_, i) => wedge(i, n, D)), [n, D])
  const canPick = (phase === 'choose' || phase === 'empty' || phase === 'king') && taken.length < n

  const take = (i: number) => {
    if (!canPick || taken.includes(i)) return
    const t = [...taken, i]
    setTaken(t)
    setPhase('peek')
    sfx.whoosh(0.25)
    if (crowned) {
      later(700, () => {
        setPhase('empty')
        sfx.pop(1)
      })
      return
    }
    later(550, () => ksfx.drum())
    later(1500, () => {
      if (i === lucky) {
        setPhase('king')
        setCrowned(true)
        ksfx.fanfare()
        later(1300, () => sfx.cheer())
      } else {
        setPhase('empty')
        sfx.pop(1.2)
      }
    })
  }

  const last = taken[taken.length - 1]
  const w = last === undefined ? null : wedges[last]
  const scale = Math.min(1.35, (P * 0.62) / (D / 2))
  const all = taken.length >= n

  return (
    <div className="layer v-bg k-bg k-cake" style={{ backgroundImage: 'url(/img/zvyky/stul.webp)' }}>
      <img className="k-plate" src={`${IMG}/kolac/talir.webp`} alt="" draggable={false} style={{ left: cx - D * 0.61, top: cy - D * 0.61, width: D * 1.22, height: D * 1.22 }} />
      {wedges.map((s, i) => {
        const off = D * 0.007
        return (
          <button
            key={i}
            className={'k-slice' + (taken.includes(i) ? ' gone' : '')}
            style={{ ...s.style, left: cx - D / 2 + s.x + Math.cos(s.mid) * off, top: cy - D / 2 + s.y + Math.sin(s.mid) * off }}
            onClick={() => take(i)}
            aria-label={`Dílek ${i + 1}`}
          />
        )
      })}

      {phase !== 'ready' && <img className="k-plate" src={`${IMG}/kolac/talir.webp`} alt="" draggable={false} style={{ left: px - P / 2, top: py - P / 2, width: P, height: P }} />}
      {w && (
        <FlyFrom key={last} dx={cx - D / 2 + w.x + w.w / 2 - px} dy={cy - D / 2 + w.y + w.h / 2 - py} ms={600} className="k-served" style={{ left: px, top: py }}>
          <div style={{ ...w.style, transform: `translate(-50%, -50%) rotate(${Math.PI / 2 - w.mid}rad) scale(${scale})` }} />
        </FlyFrom>
      )}
      {phase === 'king' && (
        <>
          <span className="k-king-glow" style={{ left: px, top: py }} />
          <img className="k-almond" src={`${IMG}/kolac/mandle.webp`} alt="Mandle" draggable={false} style={{ left: px, top: py, width: P * 0.34 }} />
          <img className="k-paper-crown" src={`${IMG}/kolac/koruna.webp`} alt="Koruna" draggable={false} style={{ left: px, top: py - P * 0.62, width: P * 0.62 }} />
        </>
      )}

      {phase === 'ready' && <Banner title="Tříkrálový koláč" sub="Uvnitř jednoho dílku je schovaná celá mandle. Kdo ji najde, bude dnes král!" />}
      {phase === 'choose' && <Banner id="c" small title="Vyber si dílek" />}
      {phase === 'peek' && <Banner id={'k' + last} small title={crowned ? 'Tady máš koláč!' : 'Je uvnitř mandle?'} />}
      {phase === 'empty' && (
        <Banner id={'e' + last} small title={crowned ? 'Mňam! Dobrou chuť.' : 'Mňam! Uvnitř nic není.'} sub={all ? undefined : `Další si vybírá ${taken.length + 1}. dítě z ${n}`} />
      )}
      {phase === 'king' && <Banner id="king" title="Mandle! Máme krále!" sub={all ? 'Dnes nosíš korunu ty.' : 'Dnes nosíš korunu ty. A ostatní si vezmou koláč taky!'} />}
      {phase === 'ready' && <StartButton label="Krájet" onClick={() => setPhase('choose')} />}
      {crowned && phase !== 'peek' && <NextButton onClick={onDone} />}
    </div>
  )
}
