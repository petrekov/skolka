import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { xmasAmbient } from '../../audio/songs'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import './vanoce.css'

// Joulupukkiho hora Korvatunturi má tvar ucha a je celá zanesená nepořádkem.
// Každé dítě vezme jeden kousek a přenese ho prstem do koše (funguje i víc dotyků najednou).

const COUNT = 23
const BG = '/img/vanoce/korvatunturi.webp'
/** Rozměry obrázku pozadí (kvůli přepočtu object-fit: cover). */
const BG_W = 1536
const BG_H = 1024
/** Vnitřek ucha v obrázku (poměr 0..1): střed a poloosy elipsy, kam se rozmístí nepořádek. */
const EAR = { cx: 0.53, cy: 0.4, rx: 0.12, ry: 0.18 }

export const JUNK = ['snih', 'sisky', 'vetvicka', 'list', 'pirko', 'papir', 'stuha', 'rukavice', 'ponozka', 'kamen', 'jehlici', 'kolecko']

type Piece = { id: number; kind: string; x: number; y: number; rot: number; size: number }
type Drag = { pid: number; x: number; y: number; dx: number; dy: number }

/** Rozmístění kousků po vnitřku ucha – deterministicky (pseudonáhoda), bez velkého překrývání. */
function layout(): Piece[] {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const out: Piece[] = []
  let tries = 0
  while (out.length < COUNT && tries < 5000) {
    tries++
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(rnd()) * 0.95
    const x = EAR.cx + Math.cos(a) * r * EAR.rx
    const y = EAR.cy + Math.sin(a) * r * EAR.ry
    const minD = tries < 3000 ? 0.05 : 0.035
    if (out.some((p) => Math.hypot((p.x - x) * (BG_W / BG_H), p.y - y) < minD)) continue
    out.push({ id: out.length, kind: JUNK[out.length % JUNK.length], x, y, rot: (rnd() - 0.5) * 80, size: 0.85 + rnd() * 0.4 })
  }
  return out
}

/** Přepočet z obrázku (0..1) do obrazovky pro object-fit: cover. */
function useCover() {
  const [vw, setVw] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const on = () => setVw({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const k = Math.max(vw.w / BG_W, vw.h / BG_H)
  const iw = BG_W * k
  const ih = BG_H * k
  return { k, map: (x: number, y: number) => [(vw.w - iw) / 2 + x * iw, (vw.h - ih) / 2 + y * ih] as const }
}

export default function EarClean({ onDone }: StationProps) {
  const pieces = useMemo(layout, [])
  const [gone, setGone] = useState<Set<number>>(() => new Set())
  // Tažení: poloha prstu se píše rovnou do prvku (bez překreslení celé hry při každém pohybu –
  // na slabé tabuli by se jinak kousek „nehnul“, dokud ho dítě nepustí).
  const drag = useRef<Record<number, Drag>>({})
  const [, setDragging] = useState(0) // jen kvůli překreslení při začátku a konci tažení
  const els = useRef<(HTMLButtonElement | null)[]>([])
  const raf = useRef(0)
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([])
  const [gulp, setGulp] = useState(0)
  const binRef = useRef<HTMLImageElement>(null)
  const { k, map } = useCover()
  const left = COUNT - gone.size
  const done = left === 0
  const burstId = useRef(0)

  useEffect(() => {
    setMusicVolume(0.5)
    music.play(xmasAmbient, { key: 'rano', gain: 0.8 }) // nahrávka je vyrovnaná (bez náhlého zesílení)
    for (const j of JUNK) {
      const img = new Image()
      img.src = `/img/vanoce/nepor/${j}.webp`
      img.decode?.().catch(() => {})
    }
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  useEffect(() => {
    if (done) {
      sfx.tada()
      setTimeout(() => sfx.sparkle(), 500)
    }
  }, [done])

  /** Střed koše a jestli je bod nad ním (s rezervou – malé ruce nemíří přesně). */
  const binHit = (x: number, y: number) => {
    const r = binRef.current?.getBoundingClientRect()
    if (!r) return null
    const mx = r.width * 0.3
    const my = r.height * 0.3
    const inside = x > r.left - mx && x < r.right + mx && y > r.top - my && y < r.bottom + my
    return { inside, cx: r.left + r.width / 2, cy: r.top + r.height * 0.4 }
  }

  /** Přesune právě tažené kousky na pozici prstu – nejvýš jednou za snímek. */
  const paint = () => {
    raf.current = 0
    for (const [id, d] of Object.entries(drag.current)) {
      const el = els.current[Number(id)]
      if (!el) continue
      el.style.left = `${d.x - d.dx}px`
      el.style.top = `${d.y - d.dy}px`
    }
  }

  const drop = (p: Piece, d: Drag) => {
    const hit = binHit(d.x, d.y)
    delete drag.current[p.id]
    const el = els.current[p.id]
    if (el) {
      el.classList.remove('dragging')
      // poloha se při tažení psala mimo React – vrátit ji na místo v uchu (React by ji nepřepsal)
      const [x0, y0] = map(p.x, p.y)
      el.style.left = `${x0}px`
      el.style.top = `${y0}px`
    }
    setDragging((n) => n + 1) // překreslit (kousek se vrátí nebo spadne do koše)
    if (!hit?.inside) {
      sfx.pop(0.6) // vrací se zpátky do ucha
      return
    }
    sfx.pop(1.3)
    if (COUNT - gone.size === 1) sfx.sparkle()
    setGone((s) => new Set(s).add(p.id))
    setGulp((g) => g + 1)
    const id = ++burstId.current
    setBursts((b) => [...b, { id, x: hit.cx, y: hit.cy }])
    setTimeout(() => setBursts((b) => b.filter((q) => q.id !== id)), 900)
  }

  const [ex, ey] = map(EAR.cx, EAR.cy)
  const unit = 1024 * k // velikost kousku se odvozuje od velikosti obrázku na obrazovce
  const bin = binRef.current?.getBoundingClientRect()

  return (
    <div className={'layer v-ear' + (done ? ' clean' : '')}>
      <div className="layer v-ear-stage">
        <img className="layer v-cover" src={BG} alt="" draggable={false} />
        <div className="v-aurora" />
        {/* záře a „zvukové vlny“ z vyčištěného ucha */}
        <div className="v-ear-glow" style={{ left: ex, top: ey, width: EAR.rx * 2.6 * BG_W * k, height: EAR.ry * 2.4 * BG_H * k }} />
        {done &&
          [0, 1, 2].map((i) => (
            <div key={i} className="v-ear-wave" style={{ left: ex, top: ey, height: EAR.ry * 2.2 * BG_H * k, animationDelay: `${i * 0.8}s` }} />
          ))}
      </div>
      <Snow count={60} opacity={0.6} />

      <img
        key={gulp}
        ref={binRef}
        className={'v-bin' + (gulp ? ' gulp' : '') + (Object.keys(drag.current).length ? ' wait' : '')}
        src="/img/vanoce/kos.webp"
        alt="Koš"
        draggable={false}
      />

      {pieces.map((p) => {
        const [x0, y0] = map(p.x, p.y)
        const d = drag.current[p.id]
        const isGone = gone.has(p.id)
        const s = unit * 0.088 * p.size
        const x = isGone && bin ? bin.left + bin.width / 2 : d ? d.x - d.dx : x0
        const y = isGone && bin ? bin.top + bin.height * 0.35 : d ? d.y - d.dy : y0
        const style: CSSProperties = { left: x, top: y, width: s, height: s, ['--rot' as string]: `${p.rot}deg` }
        return (
          <button
            key={p.id}
            ref={(el) => {
              els.current[p.id] = el
            }}
            className={'v-junk' + (isGone ? ' gone' : d ? ' dragging' : '')}
            style={style}
            aria-label="Nepořádek – přenes ho do koše"
            onPointerDown={(e) => {
              e.preventDefault()
              if (isGone || drag.current[p.id]) return
              try {
                e.currentTarget.setPointerCapture(e.pointerId)
              } catch {
                /* některé prohlížeče tabulí zachycení nepodporují – tažení funguje i bez něj */
              }
              sfx.pop(0.9)
              drag.current[p.id] = { pid: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - x0, dy: e.clientY - y0 }
              e.currentTarget.classList.add('dragging')
              setDragging((n) => n + 1)
            }}
            onPointerMove={(e) => {
              const cur = drag.current[p.id]
              if (!cur || cur.pid !== e.pointerId) return
              cur.x = e.clientX
              cur.y = e.clientY
              if (!raf.current) raf.current = requestAnimationFrame(paint)
            }}
            onPointerUp={(e) => {
              const cur = drag.current[p.id]
              if (cur && cur.pid === e.pointerId) drop(p, { ...cur, x: e.clientX, y: e.clientY })
            }}
            onPointerCancel={(e) => {
              const cur = drag.current[p.id]
              if (cur && cur.pid === e.pointerId) drop(p, { ...cur, x: -1e4, y: -1e4 })
            }}
          >
            <img src={`/img/vanoce/nepor/${p.kind}.webp`} alt="" draggable={false} />
          </button>
        )
      })}
      {bursts.map((b) => (
        <div key={b.id} className="v-burst" style={{ left: b.x, top: b.y }}>
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ ['--a' as string]: `${i * 45}deg` }} />
          ))}
        </div>
      ))}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {!done ? (
          <>
            <h1 className="title v-title">Vyčistěte ucho</h1>
            <p className="subtitle">Každý vezměte jeden kousek nepořádku a odneste ho do koše. Zbývá: {left}</p>
          </>
        ) : (
          <>
            <h1 className="title v-title done-badge">Ucho je čisté!</h1>
            <p className="subtitle">Joulupukki zase slyší přání všech dětí na světě.</p>
          </>
        )}
      </div>
      {done && <img className="v-joulu-done" src="/img/vanoce/joulupukki.webp" alt="Joulupukki" draggable={false} />}
      {done && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
