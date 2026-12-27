import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { homeSong, ksfx } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, Dots, IMG, NextButton, StartButton, useStation } from './common'

// Svěcená křída: velké písmeno se pomalu píše samo a děti ho obtahují rukou ve vzduchu.
// Nejdřív se jen dívají, pak píšou společně s křídou. Nakonec se nade dveřmi objeví celý nápis.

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
const LETTERS = ['K', 'M', 'B']
// jednotek za vteřinu (písmeno je vysoké 140); když píšou děti, jde křída pomaleji, ať ruka stíhá
const SPEED = { watch: 66, draw: 48 }
const HOP = 900 // přesun na začátek dalšího tahu

/** Velké písmeno, které se píše. Čáru i křídu vede jedna předem spočítaná animace. */
function BigLetter({ ch, run, speed, onEnd, H }: { ch: string; run: number; speed: number; onEnd: () => void; H: number }) {
  const g = GLYPH[ch]
  const svg = useRef<SVGSVGElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const u = H / (140 + PAD * 2)
  const paths = useMemo(() => g.strokes.map(strokePath), [g])
  const end = useRef(onEnd)
  end.current = onEnd

  useLayoutEffect(() => {
    const els = [...svg.current!.querySelectorAll<SVGPathElement>('.ink')]
    const at = (p: DOMPoint) => `translate3d(${(p.x + PAD) * u}px, ${(p.y + PAD) * u}px, 0)`
    const frames: { transform: string; ms: number }[] = []
    const anims: Animation[] = []
    const timers: number[] = []
    let t = 900 // chvilka, než si ruka najde začátek
    frames.push({ transform: at(els[0].getPointAtLength(0)), ms: 0 })
    frames.push({ transform: at(els[0].getPointAtLength(0)), ms: t })
    els.forEach((el, i) => {
      const len = el.getTotalLength()
      const ms = (len / speed) * 1000
      if (i > 0) {
        t += HOP
        frames.push({ transform: at(el.getPointAtLength(0)), ms: t })
      }
      anims.push(el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, delay: t, fill: 'both', easing: 'linear' }))
      timers.push(window.setTimeout(() => ksfx.chalk(), t))
      const n = Math.max(6, Math.round(len / 9))
      for (let k = 1; k <= n; k++) frames.push({ transform: at(el.getPointAtLength((len * k) / n)), ms: t + (ms * k) / n })
      t += ms
    })
    const total = t + 200
    frames.push({ ...frames[frames.length - 1], ms: total })
    anims.push(
      tip.current!.animate(
        frames.map((f) => ({ transform: f.transform, offset: f.ms / total })),
        { duration: total, fill: 'both', easing: 'linear' },
      ),
    )
    // konec hlásí sama animace, takže na pomalé televizi nic nepředběhne
    anims[anims.length - 1].onfinish = () => end.current()
    return () => {
      anims.forEach((a) => a.cancel())
      timers.forEach(clearTimeout)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, u, ch])

  const W = (g.w + PAD * 2) * u
  return (
    <div className="k-big" style={{ width: W, height: H, marginLeft: -W / 2 - window.innerWidth * 0.03 }}>
      <svg ref={svg} viewBox={`${-PAD} ${-PAD} ${g.w + PAD * 2} ${140 + PAD * 2}`}>
        {paths.map((d, i) => (
          <path key={i} d={d} className="guide" />
        ))}
        {paths.map((d, i) => (
          <path key={'i' + i} d={d} className="ink" pathLength={1} />
        ))}
      </svg>
      <div ref={tip} className="k-tip">
        <i />
      </div>
    </div>
  )
}

type Phase = 'ready' | 'watch' | 'watched' | 'draw' | 'drawn' | 'final'

export default function Chalk({ onDone }: StationProps) {
  const year = useMemo(() => epiphanyYear(), [])
  const { lines, width } = useMemo(() => layout(`K+M+B ${year}`), [year])
  const [phase, setPhase] = useState<Phase>('ready')
  const [li, setLi] = useState(0)
  const [run, setRun] = useState(0)
  const [lit, setLit] = useState(false)
  const { map, k, vh } = useCover(BG_W, BG_H)
  const later = useStation(homeSong, 0.35, [`${IMG}/krida.webp`, `${IMG}/postavy/kolednici.webp`])
  const ch = LETTERS[li]
  const LINE_MS = 260

  const play = (p: 'watch' | 'draw') => {
    setPhase(p)
    setRun((r) => r + 1)
  }
  const nextLetter = () => {
    if (li + 1 < LETTERS.length) {
      setLi(li + 1)
      play('watch')
    } else setPhase('final')
  }
  useEffect(() => {
    if (phase !== 'final') return
    lines.forEach((_, i) => i % 2 === 0 && later(400 + i * LINE_MS, () => ksfx.chalk()))
    later(400 + lines.length * LINE_MS + 500, () => {
      setLit(true)
      sfx.cheer()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  if (phase !== 'final') {
    // tabule nade dveřmi zblízka
    const Z = 2.45
    const [cx, cy] = [0.5 * BG_W * k * Z, 0.283 * BG_H * k * Z]
    return (
      <div
        className="layer v-bg k-bg"
        style={{
          backgroundImage: `url(${IMG}/bg-dvere.webp)`,
          backgroundSize: `${BG_W * k * Z}px ${BG_H * k * Z}px`,
          backgroundPosition: `${window.innerWidth / 2 - cx}px ${vh / 2 - cy}px`,
        }}
      >
        {phase !== 'ready' && <BigLetter key={ch} ch={ch} run={run} speed={phase === 'draw' || phase === 'drawn' ? SPEED.draw : SPEED.watch} H={vh * 0.68} onEnd={() => {
          sfx.sparkle()
          setPhase((p) => (p === 'watch' ? 'watched' : 'drawn'))
        }} />}
        {phase === 'ready' && <Banner title="Píšeme svěcenou křídou" sub="Na Tři krále se píše nade dveře K + M + B. Napíšeme to spolu – prstem do vzduchu!" />}
        {phase === 'watch' && <Banner id={'w' + li} small title="Dívejte se, jak křída píše…" />}
        {phase === 'watched' && <Banner id={'x' + li} small title="Teď vy! Zvedněte ruku." />}
        {phase === 'draw' && <Banner id={'d' + li} small title="Pište do vzduchu spolu s křídou" />}
        {phase === 'drawn' && <Banner id={'n' + li} small title={`Výborně! To je ${ch} jako ${{ K: 'Kašpar', M: 'Melichar', B: 'Baltazar' }[ch]}.`} />}
        {phase === 'ready' && <StartButton top="10vh" onClick={() => play('watch')} />}
        {phase === 'watched' && <NextButton label="Píšeme" onClick={() => play('draw')} />}
        {phase === 'drawn' && (
          <>
            <button className="big-btn green k-again" onClick={() => play('draw')}>
              Ještě jednou
            </button>
            <NextButton onClick={nextLetter} />
          </>
        )}
        {phase !== 'ready' && <Dots n={3} at={li} />}
      </div>
    )
  }

  // celý nápis se vejde do tabule nade dveřmi
  const [bx, by] = map(0.5, 0.285)
  const W = Math.min(1470 * k, window.innerWidth * 0.88)
  const H = ((140 + PAD * 2) * W) / (width + PAD * 2)
  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-dvere.webp)` }}>
      <div className="k-board" style={{ left: bx - W / 2, top: by - H / 2, width: W, height: H }}>
        {lit && <span className="k-board-glow" />}
        <svg className={'k-chalk' + (lit ? ' lit' : '')} viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${140 + PAD * 2}`}>
          {lines.map((n, i) => (
            <path key={i} d={n.d} transform={`translate(${n.x} 0)`} pathLength={1} style={{ animationDelay: `${400 + i * LINE_MS}ms` }} />
          ))}
        </svg>
      </div>
      {lit && <img className="k-carolers-in" src={`${IMG}/postavy/kolednici.webp`} alt="Koledníci" draggable={false} />}
      {!lit && <Banner bottom small title="A teď celý nápis…" />}
      {lit && (
        <div className="k-meaning">
          <Banner bottom id="d" title="Hotovo!" sub="Kašpar, Melichar a Baltazar. A latinsky to znamená: Kristus ať žehná tomuto domu." />
        </div>
      )}
      {lit && <NextButton onClick={onDone} />}
    </div>
  )
}
