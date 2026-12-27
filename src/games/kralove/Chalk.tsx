import { useMemo, useState } from 'react'
import { sfx } from '../../audio/engine'
import { homeSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, IMG, NextButton, useStation } from './common'

// Svěcenou křídou se nade dveře píše K+M+B a letopočet. Děti ťukají na svítící tečky
// po řadě a čára se mezi nimi nakreslí sama (nic se netahá).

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

/** Jedno ťuknutí: tečka a (pokud nezačíná nový tah) čára, která k ní vede. */
type Node = { x: number; y: number; d?: string; ox: number; glyph: number }

function layout(text: string) {
  const nodes: Node[] = []
  let x = 0
  ;[...text].forEach((ch, gi) => {
    const g = GLYPH[ch]
    for (const st of g.strokes) {
      let from = st.m
      nodes.push({ x: x + from[0], y: from[1], ox: x, glyph: gi })
      for (const [cmd, to] of st.s) {
        nodes.push({ x: x + to[0], y: to[1], d: `M${from[0]} ${from[1]} ${cmd}`, ox: x, glyph: gi })
        from = to
      }
    }
    x += g.w + GAP
  })
  return { nodes, width: x - GAP }
}

const PAD = 18

export default function Chalk({ onDone }: StationProps) {
  const year = useMemo(() => epiphanyYear(), [])
  const { nodes, width } = useMemo(() => layout(`K+M+B ${year}`), [year])
  const [at, setAt] = useState(0)
  const [done, setDone] = useState(false)
  const { map, k } = useCover(BG_W, BG_H)
  const later = useStation(homeSong, 0.35, [`${IMG}/krida.webp`, `${IMG}/postavy/kolednici.webp`])

  const tap = () => {
    if (at >= nodes.length) return
    ksfx.chalk()
    const n = at + 1
    setAt(n)
    // dopsaný celý znak potěší
    if (n === nodes.length || nodes[n].glyph !== nodes[at].glyph) later(300, () => sfx.sparkle())
    if (n === nodes.length)
      later(1100, () => {
        setDone(true)
        sfx.cheer()
      })
  }

  // nápis se vejde do tabule nade dveřmi
  const [bx, by] = map(0.5, 0.285)
  const W = Math.min(1470 * k, window.innerWidth * 0.88)
  const u = W / (width + PAD * 2)
  const H = (140 + PAD * 2) * u
  const cur = nodes[at]

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-dvere.webp)` }}>
      <div className="k-board" style={{ left: bx - W / 2, top: by - H / 2, width: W, height: H }}>
        {done && <span className="k-board-glow" />}
        <svg className={'k-chalk' + (done ? ' lit' : '')} viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${140 + PAD * 2}`}>
          {nodes.slice(0, at).map((n, i) => (n.d ? <path key={i} d={n.d} transform={`translate(${n.ox} 0)`} pathLength={1} /> : <circle key={i} cx={n.x} cy={n.y} r={6} />))}
        </svg>
        {cur && (
          <button key={at} className={'k-dot' + (cur.d ? '' : ' first')} style={{ left: (cur.x + PAD) * u, top: (cur.y + PAD) * u }} onClick={tap} aria-label="Další tečka">
            <i />
          </button>
        )}
      </div>

      {done && <img className="k-carolers-in" src={`${IMG}/postavy/kolednici.webp`} alt="Koledníci" draggable={false} />}

      {!done && <Banner bottom title="Píšeme svěcenou křídou" sub="Ťukejte na svítící tečky a nápis se napíše." />}
      {done && (
        <div className="k-meaning">
          <Banner bottom id="d" title="Hotovo!" sub="Kašpar, Melichar a Baltazar. A latinsky to znamená: Kristus ať žehná tomuto domu." />
        </div>
      )}
      {done && <NextButton onClick={onDone} />}
    </div>
  )
}
