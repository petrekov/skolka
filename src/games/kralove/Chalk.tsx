import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { homeSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { isLite } from '../../perf'
import { useCover } from '../zvyky/cover'
import Tale, { type Page } from './Tale'
import { Banner, BG_H, BG_W, IMG, KINGS, NextButton, StartButton, useStation } from './common'

// Svěcená křída: děti se dozvědí, kdo píše nade dveře K+M+B a proč. Pak křída sama napíše celý
// nápis a třída píše naráz s ní, jen rukou ve vzduchu. Písmena se neučí ani neobtahují.

type Pt = [number, number]
/** Tah křídou: začátek a pak úseky (SVG příkaz, koncový bod). Znak je vysoký 140. */
type Stroke = { m: Pt; s: [string, Pt][] }
type Glyph = { w: number; strokes: Stroke[] }
const L = (x: number, y: number): [string, Pt] => [`L${x} ${y}`, [x, y]]
const GLYPH: Record<string, Glyph> = {
  K: { w: 88, strokes: [{ m: [12, 0], s: [L(12, 140)] }, { m: [80, 0], s: [L(13, 78), L(84, 140)] }] },
  M: { w: 110, strokes: [{ m: [8, 140], s: [L(14, 0), L(55, 90), L(96, 0), L(102, 140)] }] },
  B: { w: 88, strokes: [{ m: [12, 0], s: [L(12, 140)] }, { m: [12, 0], s: [['C 88 -2 88 66 14 66', [14, 66]], ['C 104 66 104 142 12 140', [12, 140]]] }] },
  '+': { w: 70, strokes: [{ m: [35, 46], s: [L(35, 110)] }, { m: [4, 78], s: [L(66, 78)] }] },
  ' ': { w: 34, strokes: [] },
  0: { w: 80, strokes: [{ m: [40, 0], s: [['C -8 0 -8 140 40 140', [40, 140]], ['C 88 140 88 0 40 0', [40, 0]]] }] },
  1: { w: 60, strokes: [{ m: [12, 36], s: [L(42, 0), L(42, 140)] }] },
  2: { w: 82, strokes: [{ m: [8, 38], s: [['C 8 -14 76 -12 72 38', [72, 38]], ['C 70 72 30 102 6 140', [6, 140]], L(78, 140)] }] },
  3: { w: 80, strokes: [{ m: [10, 20], s: [['C 30 -14 84 0 66 48 C 60 62 46 66 32 66', [32, 66]], ['C 96 66 92 140 42 140 C 24 140 12 130 8 116', [8, 116]]] }] },
  4: { w: 84, strokes: [{ m: [55, 0], s: [L(5, 95), L(80, 95)] }, { m: [60, 52], s: [L(60, 140)] }] },
  5: { w: 80, strokes: [{ m: [72, 0], s: [L(18, 0), L(14, 60), ['C 90 40 96 140 38 140 C 22 140 12 132 6 120', [6, 120]]] }] },
  6: { w: 82, strokes: [{ m: [66, 6], s: [['C 20 20 4 70 8 100', [8, 100]], ['C 12 156 84 150 76 100 C 72 56 16 60 8 100', [8, 100]]] }] },
  7: { w: 80, strokes: [{ m: [6, 0], s: [L(76, 0), L(30, 140)] }] },
  8: { w: 80, strokes: [{ m: [40, 66], s: [['C -6 60 2 0 40 0', [40, 0]], ['C 78 0 86 60 40 66', [40, 66]], ['C -14 72 -6 140 40 140', [40, 140]], ['C 86 140 94 72 40 66', [40, 66]]] }] },
  9: { w: 80, strokes: [{ m: [74, 44], s: [['C 70 84 6 84 8 40', [8, 40]], ['C 10 -14 74 -12 74 44', [74, 44]], ['C 76 90 60 126 34 140', [34, 140]]] }] },
}
const GAP = 20

/** Rok nejbližších Tří králů: od března už se chystá příští rok. */
export function epiphanyYear(d = new Date()) {
  return d.getFullYear() + (d.getMonth() >= 2 ? 1 : 0)
}

/** Celý nápis: tahy posunuté na své místo. */
function layout(text: string) {
  const lines: { d: string; x: number }[] = []
  let x = 0
  for (const ch of text) {
    const g = GLYPH[ch]
    for (const st of g.strokes) lines.push({ d: strokePath(st), x })
    x += g.w + GAP
  }
  return { lines, width: x - GAP }
}
const strokePath = (st: Stroke) => `M${st.m[0]} ${st.m[1]} ` + st.s.map((q) => q[0]).join(' ')

const PAD = 18
const WRITE = 20000 // jak dlouho se nápis píše
const HOP = 280 // přesun křídy na další tah

const PAGES: Page[] = [
  {
    bg: `${IMG}/bg-vesnice.webp`,
    title: 'Koledníci',
    text: 'Na Tři krále chodí od domu k domu koledníci. Mají koruny jako Kašpar, Melichar a Baltazar. Zpívají koledu a všem přejí zdraví a štěstí.',
    art: <img className="k-t-carolers" src={`${IMG}/postavy/kolednici.webp`} alt="Koledníci" draggable={false} />,
    voice: 'kralove-krida-1',
  },
  {
    bg: `${IMG}/bg-dvere.webp`,
    title: 'Svěcená křída',
    text: 'Nakonec napíšou křídou nade dveře značku tří králů. Není to obyčejná křída, v kostele jí požehnali. Značka tam zůstane celý rok a přeje všem, kdo v domě bydlí, aby se jim dobře žilo.',
    art: (
      <div className="k-t-kings low">
        {KINGS.map((k) => (
          <img key={k.id} src={`${IMG}/${k.id}.webp`} alt={k.name} draggable={false} />
        ))}
      </div>
    ),
    voice: 'kralove-krida-2',
  },
]

type Phase = 'tale' | 'ready' | 'write' | 'done'

export default function Chalk({ onDone }: StationProps) {
  const year = useMemo(() => epiphanyYear(), [])
  const { lines, width } = useMemo(() => layout(`K+M+B ${year}`), [year])
  const [phase, setPhase] = useState<Phase>('tale')
  const svg = useRef<SVGSVGElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const { map, k } = useCover(BG_W, BG_H)
  useStation(homeSong, 0.35, [`${IMG}/bg-dvere.webp`, `${IMG}/krida.webp`, `${IMG}/postavy/kolednici.webp`])

  // celý nápis se vejde do tabule nade dveřmi
  const [bx, by] = map(0.5, 0.285)
  const W = Math.min(1470 * k, window.innerWidth * 0.88)
  const u = W / (width + PAD * 2)
  const H = (140 + PAD * 2) * u

  // čáru i křídu vedou předem spočítané animace
  useLayoutEffect(() => {
    if (phase !== 'write') return
    const els = [...svg.current!.querySelectorAll('path')]
    const lens = els.map((el) => el.getTotalLength())
    const speed = lens.reduce((a, b) => a + b, 0) / (WRITE - HOP * els.length)
    const frames: { transform: string; ms: number }[] = []
    const anims: Animation[] = []
    const timers: number[] = []
    let t = 1200 // chvilka na zvednutí ruky
    els.forEach((el, i) => {
      const at = (d: number) => {
        const q = el.getPointAtLength(d)
        return `translate3d(${(q.x + lines[i].x + PAD) * u}px, ${(q.y + PAD) * u}px, 0)`
      }
      if (i === 0) frames.push({ transform: at(0), ms: 0 })
      else t += HOP
      frames.push({ transform: at(0), ms: t })
      const ms = lens[i] / speed
      // na slabé tabuli čára přibývá po kouskách (schová je záře křídy), aby se nápis nepřekresloval každý snímek
      anims.push(el.animate([{ strokeDashoffset: 1.02 }, { strokeDashoffset: 0 }], { duration: ms, delay: t, fill: 'both', easing: isLite() ? `steps(${Math.max(4, Math.round(lens[i] / 12))}, end)` : 'linear' }))
      timers.push(window.setTimeout(() => ksfx.chalk(), t))
      const n = Math.max(4, Math.round(lens[i] / 20))
      for (let j = 1; j <= n; j++) frames.push({ transform: at((lens[i] * j) / n), ms: t + (ms * j) / n })
      t += ms
    })
    const move = tip.current!.animate(
      frames.map((f) => ({ transform: f.transform, offset: f.ms / t })),
      { duration: t, fill: 'both', easing: 'linear' },
    )
    // konec hlásí sama animace, takže na pomalé televizi nic nepředběhne
    move.onfinish = () => {
      setPhase('done')
      sfx.cheer()
    }
    return () => {
      ;[move, ...anims].forEach((a) => a.cancel())
      timers.forEach(clearTimeout)
    }
  }, [phase, u, lines])

  if (phase === 'tale') return <Tale pages={PAGES} last="Jdeme psát" onEnd={() => setPhase('ready')} />

  const done = phase === 'done'
  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-dvere.webp)` }}>
      {phase !== 'ready' && (
        <div className="k-board" style={{ left: bx - W / 2, top: by - H / 2, width: W, height: H }}>
          {done && <span className="k-board-glow" />}
          <svg ref={svg} className={'k-chalk' + (done ? ' lit' : '')} viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${140 + PAD * 2}`}>
            {lines.map((n, i) => (
              <path key={i} d={n.d} transform={`translate(${n.x} 0)`} pathLength={1} />
            ))}
          </svg>
          {!done && (
            <div ref={tip} className="k-tip">
              <i />
            </div>
          )}
        </div>
      )}
      {done && <img className="k-carolers-in" src={`${IMG}/postavy/kolednici.webp`} alt="Koledníci" draggable={false} />}
      {phase === 'ready' && <Banner bottom title="Zvedněte ruku!" sub="Každý má ve vzduchu svou kouzelnou křídu. Budeme psát všichni najednou." />}
      {phase === 'ready' && <StartButton label="Píšeme" top="8vh" onClick={() => setPhase('write')} />}
      {phase === 'write' && <Banner bottom small title="Píšeme do vzduchu!" />}
      {done && (
        <div className="k-meaning">
          <Banner bottom id="d" title="Hotovo!" sub="Kašpar, Melichar a Baltazar. A latinsky to znamená: Kristus ať žehná tomuto domu." />
        </div>
      )}
      {done && <NextButton onClick={onDone} />}
    </div>
  )
}
