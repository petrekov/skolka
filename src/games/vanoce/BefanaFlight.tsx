import { useEffect, useRef, useState } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { magicWaltz } from '../../audio/songs'
import { useCanvasLoop } from '../../components/useCanvasLoop'
import type { StationProps } from '../../components/GameShell'
import './vanoce.css'

// Let s Befanou: čarodějnice letí po různých drahách a děti je rukou kreslí ve vzduchu
// (hrubá motorika). Dráha se nejdřív ukáže tečkovaně, pak po ní Befana proletí a nechá
// za sebou zlatou stopu. Lety se střídají zleva doprava a zprava doleva.

type Pt = [number, number]
type Route = { name: string; f: (t: number) => Pt; speed: number }

const TAU = Math.PI * 2
const tri = (x: number) => 1 - 4 * Math.abs(Math.round(x - 0.25) - (x - 0.25)) // trojúhelníková vlna -1..1

/** Lomená čára přes body (rovnoměrně podle délky úseků v souřadnicích 0..1). */
function polyline(pts: Pt[]): (t: number) => Pt {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
  const total = seg.reduce((x, y) => x + y, 0)
  return (t) => {
    let d = t * total
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) {
        const k = Math.min(1, d / seg[i])
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]
      }
      d -= seg[i]
    }
    return pts[pts.length - 1]
  }
}

/** Plocha pro let je zhruba 2× širší než vyšší – kruh proto potřebuje poloviční vodorovný poloměr. */
const ASP = 0.5

/** Kolečka: let po přímce a na ní N celých koleček nahoru. */
function circles(n: number, ry: number): (t: number) => Pt {
  const base = 0.62
  const rx = ry * ASP
  return (t) => {
    const u = Math.min(n - 1e-9, t * n)
    const k = Math.floor(u)
    const s = u - k
    const cx = (k + 0.5) / n
    const x0 = k / n
    if (s < 0.4) return [x0 + (cx - x0) * (s / 0.4), base] // přílet ke kolečku
    const th = TAU * ((s - 0.4) / 0.6)
    if (k === n - 1 && s > 0.999) return [cx, base]
    return [cx + rx * Math.sin(th), base - ry + ry * Math.cos(th)]
  }
}

const star = (() => {
  const v = (k: number): Pt => {
    const a = -Math.PI / 2 + (k * TAU) / 5
    return [0.5 + 0.25 * Math.cos(a), 0.55 + 0.5 * Math.sin(a)]
  }
  return polyline([3, 0, 2, 4, 1, 3].map(v))
})()

/**
 * Dráhy v souřadnicích 0..1 (x zleva doprava, y shora dolů).
 * Rychlost = kolik šířek obrazovky za sekundu. Befana letí hodně rychle (každý let ~1,5–2,5 s),
 * děti kreslí celou paží ve vzduchu s ní. Pořadí střídá vlny, zuby a kulaté tvary.
 */
export const ROUTES: Route[] = [
  { name: 'Vlnky', speed: 0.78, f: (t) => [t, 0.5 + 0.16 * Math.sin(TAU * 2 * t)] },
  { name: 'Velké kopce', speed: 0.78, f: (t) => [t, 0.52 - 0.3 * Math.sin(TAU * 1.5 * t)] },
  {
    name: 'Velký kruh',
    speed: 0.82,
    f: (t) => {
      const a = Math.PI + TAU * t
      return [0.5 + 0.46 * ASP * Math.cos(a), 0.5 - 0.46 * Math.sin(a)]
    },
  },
  { name: 'Zuby', speed: 0.98, f: (t) => [t, 0.5 - 0.22 * tri(5 * t)] },
  { name: 'Kolečka', speed: 1.18, f: circles(3, 0.22) },
  {
    name: 'Smyčky',
    speed: 0.82,
    f: (t) => {
      const a = TAU * 4 * t
      return [t - 0.055 * Math.sin(a), 0.52 + 0.16 * Math.cos(a) - 0.04]
    },
  },
  {
    name: 'Osmička',
    speed: 1.68,
    f: (t) => {
      const a = TAU * 2 * t
      return [0.5 + 0.47 * Math.sin(a), 0.5 + 0.72 * Math.sin(a) * Math.cos(a)]
    },
  },
  { name: 'Prudce nahoru a dolů', speed: 0.98, f: (t) => [t, 0.5 - 0.36 * tri(3 * t + 0.25)] },
  {
    name: 'Spirála',
    speed: 1.06,
    f: (t) => {
      const a = Math.PI + TAU * 3 * t
      const r = 1 - 0.88 * t
      return [0.5 + 0.48 * ASP * r * Math.cos(a), 0.5 - 0.48 * r * Math.sin(a)]
    },
  },
  {
    name: 'Obří smyčky',
    speed: 0.84,
    f: (t) => {
      const a = TAU * 2 * t
      return [t - 0.13 * Math.sin(a), 0.5 + 0.3 * Math.cos(a) - 0.1]
    },
  },
  { name: 'Hvězda', speed: 0.98, f: star },
  { name: 'Rychlé zuby', speed: 1.54, f: (t) => [t, 0.5 - 0.26 * tri(7 * t)] },
  {
    name: 'Kolotoč',
    speed: 0.92,
    f: (t) => {
      const a = TAU * 3 * t
      return [t - 0.09 * Math.sin(a), 0.5 + 0.22 * Math.cos(a) - 0.06]
    },
  },
]

/** Celý let: všech 13 tvarů a pak ještě 7 oblíbených znovu (zrcadlově), ať let trvá o polovinu déle. */
const FLIGHT: Route[] = [...ROUTES, ...[0, 4, 6, 8, 10, 1, 12].map((i) => ROUTES[i])]

const SHOW_S = 0.7 // jak dlouho se dráha ukazuje, než Befana vyletí
const PAUSE_S = 0.2 // pauza po doletu
const SAMPLES = 400

type Prepared = { pts: Pt[]; len: number[]; total: number }

/** Přepočet dráhy do pixelů + délka oblouku, aby Befana letěla stálou rychlostí i ve smyčkách. */
function prepare(r: Route, w: number, h: number, flip: boolean): Prepared {
  const mxL = w * 0.08
  const mxR = w * 0.13 // vpravo je panel pro učitelku
  const myTop = h * 0.16
  const myBot = h * 0.12
  const pts: Pt[] = []
  const len: number[] = []
  let total = 0
  for (let i = 0; i <= SAMPLES; i++) {
    const [x, y] = r.f(i / SAMPLES)
    const px = mxL + (flip ? 1 - x : x) * (w - mxL - mxR)
    const py = myTop + y * (h - myTop - myBot)
    if (i) total += Math.hypot(px - pts[i - 1][0], py - pts[i - 1][1])
    pts.push([px, py])
    len.push(total)
  }
  return { pts, len, total }
}

function at(p: Prepared, d: number): { x: number; y: number; i: number } {
  const { pts, len } = p
  let lo = 0
  let hi = len.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (len[mid] < d) lo = mid + 1
    else hi = mid
  }
  const i = Math.max(1, lo)
  const seg = len[i] - len[i - 1] || 1
  const k = Math.min(1, Math.max(0, (d - len[i - 1]) / seg))
  return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, i }
}

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number }

export default function BefanaFlight({ onDone }: StationProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const witch = useRef(Object.assign(new Image(), { src: '/img/vanoce/befana-let.webp' }))
  const [phase, setPhase] = useState<'ready' | 'fly' | 'done'>('ready')
  const [route, setRoute] = useState(0)
  const st = useRef({
    phase: 'ready' as typeof phase,
    route: 0,
    t0: 0,
    prep: null as Prepared | null,
    key: '',
    sparks: [] as Spark[],
    heading: 0,
    face: 1,
  })
  st.current.phase = phase

  useEffect(() => {
    setMusicVolume(0.3)
    music.play(magicWaltz, { key: 'befana', gain: 1.8 })
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  useCanvasLoop(
    ref,
    (g, w, h, dt, now) => {
      const s = st.current
      g.clearRect(0, 0, w, h)
      if (s.phase !== 'fly') return
      if (!s.t0) s.t0 = now
      const r = FLIGHT[s.route]
      const flip = s.route % 2 === 1
      const key = `${s.route}|${w}|${h}`
      if (s.key !== key) {
        s.prep = prepare(r, w, h, flip)
        s.key = key
        s.face = flip ? -1 : 1
      }
      const p = s.prep!
      const el = now - s.t0
      const flyS = p.total / (r.speed * w)
      const flown = Math.min(p.total, Math.max(0, (el - SHOW_S) / flyS) * p.total)
      const lw = Math.max(4, h * 0.012)

      // dráha dopředu: tečkovaná, při ukázce pulzuje
      const show = Math.min(1, el / 0.8)
      g.save()
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.setLineDash([lw * 0.1, lw * 2.2])
      g.lineWidth = lw * 1.3
      g.strokeStyle = `rgba(255,255,255,${0.75 * show * (el < SHOW_S ? 0.75 + 0.25 * Math.sin(el * 8) : 1)})`
      g.beginPath()
      const cur = at(p, flown)
      g.moveTo(cur.x, cur.y)
      for (let i = cur.i; i < p.pts.length; i++) g.lineTo(p.pts[i][0], p.pts[i][1])
      g.stroke()
      g.setLineDash([])

      // zlatá stopa za Befanou
      if (flown > 0) {
        g.shadowColor = 'rgba(255,200,80,0.9)'
        g.shadowBlur = lw * 2
        g.lineWidth = lw * 1.6
        g.strokeStyle = 'rgba(255,214,110,0.95)'
        g.beginPath()
        g.moveTo(p.pts[0][0], p.pts[0][1])
        for (let i = 1; i < cur.i; i++) g.lineTo(p.pts[i][0], p.pts[i][1])
        g.lineTo(cur.x, cur.y)
        g.stroke()
        g.shadowBlur = 0
      }

      // start: hvězdička na začátku dráhy
      if (flown <= 0) {
        const [sx, sy] = p.pts[0]
        g.fillStyle = 'rgba(255,230,150,0.9)'
        g.beginPath()
        g.arc(sx, sy, lw * (1.6 + 0.5 * Math.sin(el * 10)), 0, TAU)
        g.fill()
      }

      // jiskry z koštěte
      const ahead = at(p, Math.min(p.total, flown + 4))
      const dx = ahead.x - cur.x
      const dy = ahead.y - cur.y
      if (flown > 0 && flown < p.total) {
        for (let n = 0; n < 3; n++)
          s.sparks.push({ x: cur.x, y: cur.y, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.2) * 80, life: 0, max: 0.6 + Math.random() * 0.6 })
      }
      g.globalCompositeOperation = 'lighter'
      g.fillStyle = '#ffd98a'
      s.sparks = s.sparks.filter((sp) => (sp.life += dt) < sp.max)
      for (const sp of s.sparks) {
        sp.x += sp.vx * dt
        sp.y += sp.vy * dt
        g.globalAlpha = 1 - sp.life / sp.max
        g.beginPath()
        g.arc(sp.x, sp.y, lw * 0.35, 0, TAU)
        g.fill()
      }
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'

      // Befana (obrázek letí doprava; při letu doleva se zrcadlí, mírně se naklání po směru)
      const img = witch.current
      if (Math.abs(dx) > 0.5) s.face = dx > 0 ? 1 : -1
      if (dx || dy) {
        const target = Math.max(-0.5, Math.min(0.5, Math.atan2(dy, Math.abs(dx) || 0.001)))
        s.heading += (target - s.heading) * Math.min(1, dt * 6)
      }
      if (img.complete && img.naturalWidth) {
        const ih = h * 0.24
        const iw = (ih * img.naturalWidth) / img.naturalHeight
        g.translate(cur.x, cur.y)
        g.scale(s.face, 1)
        g.rotate(s.heading)
        g.drawImage(img, -iw * 0.45, -ih * 0.6, iw, ih)
      }
      g.restore()

      // konec dráhy -> další
      if (flown >= p.total && el > SHOW_S + flyS + PAUSE_S) {
        s.sparks = []
        if (s.route + 1 >= FLIGHT.length) {
          s.phase = 'done'
          setPhase('done')
          sfx.tada()
        } else {
          s.route++
          s.t0 = now
          setRoute(s.route)
          sfx.sparkle()
        }
      }
    },
    { maxPixels: 1_400_000 },
  )

  const start = () => {
    Object.assign(st.current, { route: 0, t0: 0, key: '', sparks: [] })
    setRoute(0)
    music.play(magicWaltz, { key: 'befana', gain: 1.8 })
    setMusicVolume(0.5)
    sfx.whoosh(0.8)
    setPhase('fly')
  }

  return (
    <div className="layer v-bg" style={{ backgroundImage: 'url(/img/vanoce/italie.webp)' }}>
      <canvas ref={ref} className="layer" style={{ width: '100%', height: '100%', pointerEvents: 'none' }} />

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Let s Befanou</h1>
            <p className="subtitle">Postavte se a kreslete rukou ve vzduchu, kudy Befana letí.</p>
          </>
        )}
        {phase === 'fly' && (
          <h1 key={route} className="title v-title v-route">
            {FLIGHT[route].name}
          </h1>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Výborně!</h1>
            <p className="subtitle">Befana vám děkuje. Teď už víte, jak se létá na koštěti!</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <img className="v-befana-ready" src="/img/vanoce/befana-let.webp" alt="" draggable={false} />
          <button className="big-btn green" style={{ pointerEvents: 'auto' }} onClick={start}>
            Start
          </button>
        </div>
      )}
      {phase === 'fly' && (
        <div className="v-route-dots">
          {FLIGHT.map((_, i) => (
            <i key={i} className={i < route ? 'done' : i === route ? 'on' : ''} />
          ))}
        </div>
      )}
      {phase === 'done' && (
        <>
          <img className="v-befana-done" src="/img/vanoce/befana-let.webp" alt="Befana" draggable={false} />
          <button className="big-btn green next-btn" onClick={onDone}>
            Dál
          </button>
        </>
      )}
    </div>
  )
}
