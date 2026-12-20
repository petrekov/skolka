import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { audio, inst, music, setMusicVolume, sfx, sfxOut } from '../../audio/engine'
import { appleSong } from '../../audio/places'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle } from './cover'
import { getKids } from './kids'
import './zvyky.css'

// Rozkrajování jablíčka. Na prkénku leží půlky jablíček rozkrojených napříč – uvnitř
// je hvězdička z jadérek (5, 6 nebo 7 cípů) a jablíčka jsou červená, zelená a žlutá.
// Děti hledají dvě půlky stejného jablíčka. Když je najdou, jadérka vyletí na nebe
// a stanou se hvězdami souhvězdí Chobotničky. Jablíček je tolik, kolik je dětí,
// a hvězdy se mezi ně rozdělí tak, aby s posledním jablíčkem bylo souhvězdí celé.
// Hvězdy i čáry souhvězdí se jen posouvají a zprůhledňují (to zvládne i slabá tabule).

const IMG = '/img/zvyky/jablka'
const COLORS = ['cervene', 'zelene', 'zlute'] as const
const POINTS = [5, 6, 7] as const
/** Nejvýš tolik dvojic je na prkénku najednou (víc by se na tabuli nevešlo). */
const PER_BOARD = 5

// ---------- souhvězdí Chobotničky (souřadnice 0–1 v rámečku na obloze) ----------
const STAR: Record<string, [number, number]> = {
  // hlava (oblouk zleva doprava)
  h0: [0.32, 0.4], h1: [0.31, 0.28], h2: [0.345, 0.17], h3: [0.41, 0.09], h4: [0.47, 0.06],
  h5: [0.53, 0.06], h6: [0.59, 0.09], h7: [0.655, 0.17], h8: [0.69, 0.28], h9: [0.68, 0.4],
  // oči
  e0: [0.43, 0.27], e1: [0.57, 0.27],
  // spodek hlavy, odkud rostou chapadla
  a1: [0.36, 0.45], a2: [0.42, 0.46], a3: [0.47, 0.46], b3: [0.53, 0.46], b2: [0.58, 0.46], b1: [0.64, 0.45],
  // chapadla
  ol1: [0.24, 0.47], ol2: [0.17, 0.56], ol3: [0.14, 0.68], ol4: [0.18, 0.77],
  or1: [0.76, 0.47], or2: [0.83, 0.56], or3: [0.86, 0.68], or4: [0.82, 0.77],
  a1x: [0.3, 0.56], a1y: [0.27, 0.68], a1z: [0.3, 0.8],
  a2x: [0.39, 0.58], a2y: [0.37, 0.72], a2z: [0.4, 0.85],
  a3x: [0.47, 0.6], a3y: [0.45, 0.75], a3z: [0.46, 0.9],
  b3x: [0.53, 0.6], b3y: [0.55, 0.75], b3z: [0.54, 0.9],
  b2x: [0.61, 0.58], b2y: [0.63, 0.72], b2z: [0.6, 0.85],
  b1x: [0.7, 0.56], b1y: [0.73, 0.68], b1z: [0.7, 0.8],
}
/** Pořadí, v jakém se hvězdy rozsvěcují: hlava, oči, spodek, pak chapadlo za chapadlem. */
const ORDER = [
  'h0', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'e0', 'e1',
  'a1', 'a2', 'a3', 'b3', 'b2', 'b1',
  'ol1', 'ol2', 'ol3', 'ol4', 'a1x', 'a1y', 'a1z', 'a2x', 'a2y', 'a2z', 'a3x', 'a3y', 'a3z',
  'b3x', 'b3y', 'b3z', 'b2x', 'b2y', 'b2z', 'b1x', 'b1y', 'b1z', 'or1', 'or2', 'or3', 'or4',
]
const chain = (...ids: string[]) => ids.slice(1).map((id, i) => [ids[i], id] as [string, string])
const EDGES: [string, string][] = [
  ...chain('h0', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9'),
  ...chain('h0', 'a1', 'a2', 'a3', 'b3', 'b2', 'b1', 'h9'),
  ...chain('h0', 'ol1', 'ol2', 'ol3', 'ol4'),
  ...chain('h9', 'or1', 'or2', 'or3', 'or4'),
  ...chain('a1', 'a1x', 'a1y', 'a1z'),
  ...chain('a2', 'a2x', 'a2y', 'a2z'),
  ...chain('a3', 'a3x', 'a3y', 'a3z'),
  ...chain('b3', 'b3x', 'b3y', 'b3z'),
  ...chain('b2', 'b2x', 'b2y', 'b2z'),
  ...chain('b1', 'b1x', 'b1y', 'b1z'),
]
const IDX = Object.fromEntries(ORDER.map((id, i) => [id, i]))

/** Kolik hvězd dá které jablíčko: rozdělí všechny hvězdy co nejrovnoměrněji mezi `kids` jablíček. */
function shares(kids: number) {
  const base = Math.floor(ORDER.length / kids)
  const extra = ORDER.length % kids
  // jablíčka s hvězdou navíc rozházíme, ať nejsou všechna na začátku
  const bonus = new Set(shuffle([...Array(kids).keys()]).slice(0, extra))
  return [...Array(kids).keys()].map((i) => base + (bonus.has(i) ? 1 : 0))
}

/** Rozdělí jablíčka na prkénka po nejvýš PER_BOARD dvojicích (co nejrovnoměrněji). */
function boardSizes(kids: number) {
  const n = Math.ceil(kids / PER_BOARD)
  return [...Array(n).keys()].map((i) => Math.floor(kids / n) + (i < kids % n ? 1 : 0))
}

type Half = { key: string; type: string; color: string; points: number; slot: number; rot: number }

function makeBoard(pairs: number, b: number): Half[] {
  const types = shuffle(COLORS.flatMap((c) => POINTS.map((p) => `${c}-${p}`))).slice(0, pairs)
  const slots = shuffle([...Array(pairs * 2).keys()])
  return types.flatMap((t, i) => {
    const [color, p] = t.split('-')
    return [0, 1].map((k) => ({ key: `${b}-${t}-${k}`, type: t, color, points: Number(p), slot: slots[i * 2 + k], rot: Math.random() * 360 }))
  })
}

/** Hvězdička z jadérek uprostřed půlky (SVG přes obrázek, počet cípů přesně podle `points`). */
function Core({ points }: { points: number }) {
  const star = [...Array(points * 2).keys()]
    .map((i) => {
      const a = (Math.PI * i) / points - Math.PI / 2
      const r = i % 2 ? 11 : 31
      return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`
    })
    .join(' ')
  return (
    <svg className="z-core" viewBox="-50 -50 100 100">
      <polygon points={star} fill="rgba(222, 190, 112, 0.78)" stroke="rgba(150, 110, 50, 0.6)" strokeWidth="1" strokeLinejoin="round" />
      {[...Array(points).keys()].map((i) => {
        const deg = (360 * i) / points
        // jadérko leží v cípu hvězdy, špičkou ke středu (na obrázku míří špička nahoru)
        return <image key={i} href={`${IMG}/jaderko.webp`} x={-6.5} y={-27.5} width={13} height={16.6} transform={`rotate(${deg}) rotate(180 0 -19.2)`} />
      })}
    </svg>
  )
}

type Phase = 'ready' | 'play' | 'done'

export default function Apples({ onDone }: StationProps) {
  const kids = useMemo(() => getKids(), [])
  const share = useMemo(() => shares(kids), [kids])
  const sizes = useMemo(() => boardSizes(kids), [kids])
  const [phase, setPhase] = useState<Phase>('ready')
  const [board, setBoard] = useState(0)
  const [halves, setHalves] = useState<Half[]>(() => makeBoard(sizes[0], 0))
  const [sel, setSel] = useState<string | null>(null)
  const [gone, setGone] = useState<Set<string>>(new Set())
  const [join, setJoin] = useState<{ a: string; b: string; x: number; y: number } | null>(null)
  const [shake, setShake] = useState<{ keys: string[]; n: number } | null>(null)
  const [found, setFound] = useState(0)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const starRefs = useRef<(HTMLSpanElement | null)[]>([])
  const lineRefs = useRef<(HTMLDivElement | null)[]>([])
  const lit = useRef(0)
  const busy = useRef(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    preload([...COLORS.map((c) => `${IMG}/${c}.webp`), `${IMG}/jaderko.webp`, `${IMG}/cele.webp`, `${IMG}/nuz.webp`])
    setMusicVolume(0.4)
    music.play(appleSong)
    return () => {
      window.removeEventListener('resize', on)
      timers.current.forEach(clearTimeout)
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  // rozvržení: souhvězdí nahoře na obloze, půlky ve dvou řadách dole na prkénku
  const BH = vp.h * 0.38
  const BW = Math.min(BH * 1.25, vp.w * 0.8)
  const BL = vp.w / 2 - BW / 2
  const BT = vp.h * 0.15
  const starPos = (id: string) => ({ x: BL + STAR[id][0] * BW, y: BT + STAR[id][1] * BH })
  const pairs = sizes[board]
  const cols = pairs
  const gap = Math.min(vp.w * 0.16, (vp.w * 0.78) / Math.max(cols, 1))
  const d = Math.min(vp.h * 0.2, gap * 0.9)
  const slotPos = (slot: number) => ({
    x: vp.w / 2 + ((slot % cols) - (cols - 1) / 2) * gap,
    y: vp.h * (slot < cols ? 0.665 : 0.87),
  })

  /** Rozsvítí `n` dalších hvězd: přiletí z bodu (x, y). Vrací, za jak dlouho (ms) přistane poslední. */
  const launch = (n: number, x: number, y: number) => {
    const first = lit.current
    const stagger = Math.min(0.14, 1.4 / n)
    const c = audio()
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]
    for (let k = 0; k < n; k++) {
      const i = first + k
      const el = starRefs.current[i]
      if (!el) continue
      const p = starPos(ORDER[i])
      const delay = k * stagger
      el.style.transition = 'none'
      el.style.transform = `translate(${x - p.x}px, ${y - p.y}px) scale(0.5)`
      el.style.opacity = '1'
      void el.offsetWidth
      el.style.transition = `transform 0.85s cubic-bezier(0.35, 0.1, 0.25, 1) ${delay}s`
      el.style.transform = 'none'
      // každá hvězda zacinká při přistání, stoupající tóny
      const f = 880 * 2 ** (scale[(i % scale.length)] / 12)
      inst.bell(sfxOut(), c.currentTime + delay + 0.8, f, 0.6, 0.35)
    }
    lit.current = first + n
    const landMs = ((n - 1) * stagger + 0.85) * 1000
    // čáry souhvězdí se objeví, až jsou obě jejich hvězdy na místě
    later(() => {
      EDGES.forEach(([a, b], j) => {
        if (IDX[a] < lit.current && IDX[b] < lit.current) {
          const ln = lineRefs.current[j]
          if (ln) ln.style.opacity = '1'
        }
      })
    }, landMs)
    return landMs
  }

  const tap = (h: Half) => {
    if (phase !== 'play' || busy.current || gone.has(h.key)) return
    if (!sel) {
      setSel(h.key)
      sfx.pop(1.2)
      return
    }
    if (sel === h.key) {
      setSel(null)
      return
    }
    const other = halves.find((x) => x.key === sel)!
    if (other.type !== h.type) {
      sfx.nope()
      setShake({ keys: [sel, h.key], n: Date.now() })
      setSel(null)
      return
    }
    // dvojice! půlky se k sobě přisunou a jadérka vyletí na nebe
    busy.current = true
    setSel(null)
    const pa = slotPos(other.slot)
    const pb = slotPos(h.slot)
    const mid = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 }
    setJoin({ a: other.key, b: h.key, ...mid })
    sfx.sparkle()
    const n = share[found]
    const nextFound = found + 1
    later(() => {
      setGone((g) => new Set([...g, other.key, h.key]))
      const land = launch(n, mid.x, mid.y)
      later(() => {
        setJoin(null)
        setFound(nextFound)
        busy.current = false
        const boardDone = halves.every((x) => x.key === other.key || x.key === h.key || gone.has(x.key))
        if (nextFound >= kids) {
          setPhase('done')
          sfx.cheer()
        } else if (boardDone) {
          later(() => {
            const nb = board + 1
            setBoard(nb)
            setHalves(makeBoard(sizes[nb], nb))
            setGone(new Set())
          }, 500)
        }
      }, land + 200)
    }, 450)
  }

  return (
    <div className="layer v-bg z-apples" style={{ backgroundImage: 'url(/img/zvyky/jablka-pozadi.webp)' }}>
      {/* souhvězdí: čáry a hvězdy (zpočátku neviditelné) */}
      <div className={'z-constel' + (phase === 'done' ? ' done' : '')}>
        {EDGES.map(([a, b], j) => {
          const p = starPos(a)
          const q = starPos(b)
          const len = Math.hypot(q.x - p.x, q.y - p.y)
          const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI
          return <div key={j} ref={(el) => void (lineRefs.current[j] = el)} className="z-cline" style={{ left: p.x, top: p.y, width: len, rotate: `${ang}deg` }} />
        })}
        {ORDER.map((id, i) => {
          const p = starPos(id)
          return <span key={id} ref={(el) => void (starRefs.current[i] = el)} className={'z-cstar' + (id[0] === 'e' ? ' eye' : '')} style={{ left: p.x, top: p.y }} />
        })}
      </div>

      {/* půlky jablíček */}
      {phase === 'play' &&
        halves.map((h, i) => {
          const p = slotPos(h.slot)
          const joining = join && (join.a === h.key || join.b === h.key)
          const st: CSSProperties = { left: p.x - d / 2, top: p.y - d / 2, width: d, height: d, animationDelay: `${i * 0.05}s` }
          if (joining) st.transform = `translate(${(join.x - p.x) * 0.7}px, ${(join.y - p.y) * 0.7}px) scale(1.1)`
          const shaking = shake?.keys.includes(h.key)
          return (
            <button
              key={h.key + (shaking ? shake!.n : '')}
              className={'z-half' + (sel === h.key ? ' sel' : '') + (joining ? ' join' : '') + (gone.has(h.key) ? ' gone' : '') + (shaking ? ' wrong' : '')}
              style={st}
              onClick={() => tap(h)}
            >
              <div className="z-half-in" style={{ rotate: `${h.rot}deg` }}>
                <img src={`${IMG}/${h.color}.webp`} alt="" draggable={false} />
                <Core points={h.points} />
              </div>
            </button>
          )
        })}

      {phase === 'ready' && (
        <div className="z-apple-intro">
          <img src={`${IMG}/cele.webp`} alt="" draggable={false} className="z-apple-whole" />
          <img src={`${IMG}/nuz.webp`} alt="" draggable={false} className="z-apple-knife" />
        </div>
      )}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Rozkrajování jablíčka</h1>
            <p className="subtitle">Na Štědrý večer rozkrojíme jablíčko napříč – a uvnitř se schovává hvězdička! Najděte vždy dvě půlky stejného jablíčka. Jadérka pak vyletí na nebe…</p>
          </>
        )}
        {phase === 'play' && (
          <>
            <h1 className="title v-title z-small-title">Najdi dvě stejné půlky</h1>
            <p className="subtitle">
              Jablíčko {Math.min(found + 1, kids)} z {kids}
            </p>
          </>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Souhvězdí Chobotničky!</h1>
            <p className="subtitle">Každé jablíčko přidalo na nebe svoje hvězdičky. Ať vám to v novém roce svítí!</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto' }} onClick={() => setPhase('play')}>
            Krájet!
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
