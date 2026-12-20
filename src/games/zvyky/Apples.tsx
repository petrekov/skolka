import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { audio, inst, music, setMusicVolume, sfx, sfxOut } from '../../audio/engine'
import { appleSong } from '../../audio/places'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle } from './cover'
import { getKids } from './kids'
import './zvyky.css'

// Rozkrajování jablíčka. Jablíčko se rozkrojí napříč a uvnitř je hvězdička z jadérek.
// Vlevo na prkénku leží jedna půlka, vpravo tři půlky na výběr – dítě ťukne na tu, která
// k ní patří (má stejnou barvu i počet jadérek; ostatní dvě se liší v obojím). Půlky se
// spojí a jadérka vyletí na nebe, kde z nich vzniká souhvězdí Chobotničky. Jablíček je tolik,
// kolik je dětí, a 40 hvězd se mezi ně rozdělí tak, aby s posledním bylo souhvězdí celé.
// Hvězdy i čáry se jen posouvají a zprůhledňují (to zvládne i slabá tabule).

const IMG = '/img/zvyky/jablka'
const COLORS = ['cervene', 'zelene', 'zlute'] as const
const POINTS = [5, 6, 7] as const

// ---------- souhvězdí Chobotničky (souřadnice 0–1 v rámečku na obloze, rámeček je 1,25× širší než vyšší) ----------
const STAR: Record<string, [number, number]> = {}
// kulatá hlava: oblouk z 11 hvězd
;[205, 182, 159, 136, 113, 90, 67, 44, 21, -2, -25].forEach((deg, i) => {
  const a = (deg * Math.PI) / 180
  STAR[`h${i}`] = [0.5 + 0.2 * Math.cos(a), 0.37 - 0.27 * Math.sin(a)]
})
Object.assign(STAR, {
  // velká očka a úsměv
  e0: [0.43, 0.35],
  e1: [0.57, 0.35],
  m0: [0.455, 0.445],
  m1: [0.5, 0.468],
  m2: [0.545, 0.445],
  // krátká zatočená chapadla (levá; pravá jsou zrcadlově)
  t1: [0.34, 0.55], t1a: [0.28, 0.64], t1b: [0.23, 0.74], t1c: [0.17, 0.71],
  t2: [0.4, 0.58], t2a: [0.37, 0.69], t2b: [0.33, 0.8], t2c: [0.27, 0.8],
  t3: [0.465, 0.6], t3a: [0.455, 0.72], t3b: [0.43, 0.84], t3c: [0.375, 0.87],
})
for (const [l, r] of [['t1', 't6'], ['t2', 't5'], ['t3', 't4']])
  for (const s of ['', 'a', 'b', 'c']) STAR[r + s] = [1 - STAR[l + s][0], STAR[l + s][1]]

/** Pořadí rozsvěcování: hlava, očka, úsměv, spodek, pak chapadla souměrně z obou stran. */
const ORDER = [
  ...[...Array(11).keys()].map((i) => `h${i}`),
  'e0', 'e1', 'm0', 'm1', 'm2',
  't1', 't2', 't3', 't4', 't5', 't6',
  ...['t1', 't6', 't2', 't5', 't3', 't4'].flatMap((t) => [`${t}a`, `${t}b`, `${t}c`]),
]
const chain = (...ids: string[]) => ids.slice(1).map((id, i) => [ids[i], id] as [string, string])
const EDGES: [string, string][] = [
  ...chain(...[...Array(11).keys()].map((i) => `h${i}`)),
  ...chain('h0', 't1', 't2', 't3', 't4', 't5', 't6', 'h10'),
  ...chain('m0', 'm1', 'm2'),
  ...['t1', 't2', 't3', 't4', 't5', 't6'].flatMap((t) => chain(t, `${t}a`, `${t}b`, `${t}c`)),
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

type Half = { key: string; color: string; points: number; rot: number }
type Round = { ref: Half; cands: (Half & { ok: boolean })[] }

/** Jedno kolo: půlka vlevo a tři na výběr – správná a dvě, které se liší barvou i počtem jadérek. */
function makeRound(r: number): Round {
  const color = COLORS[Math.floor(Math.random() * COLORS.length)]
  const points = POINTS[Math.floor(Math.random() * POINTS.length)]
  const others = shuffle(COLORS.filter((c) => c !== color).flatMap((c) => POINTS.filter((p) => p !== points).map((p) => ({ color: c, points: p }))))
  // dvě špatné ať se liší i navzájem barvou (všechny tři barvy vedle sebe)
  const wrong = [others[0], others.find((o) => o.color !== others[0].color && o.points !== others[0].points) ?? others[1]]
  const cands = shuffle([{ color, points, ok: true }, ...wrong.map((w) => ({ ...w, ok: false }))]).map((c, i) => ({
    ...c,
    key: `${r}-c${i}`,
    rot: Math.random() * 360,
  }))
  return { ref: { key: `${r}-ref`, color, points, rot: Math.random() * 360 }, cands }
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

function HalfImg({ h }: { h: Half }) {
  return (
    <div className="z-half-in" style={{ rotate: `${h.rot}deg` }}>
      <img src={`${IMG}/${h.color}.webp`} alt="" draggable={false} />
      <Core points={h.points} />
    </div>
  )
}

/** Slabé hvězdičky na obloze za souhvězdím (náhodně, ale pokaždé stejně). */
function skyStars() {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  return [...Array(90).keys()].map((i) => ({
    x: rnd() * 100,
    y: rnd() * 56,
    s: 0.25 + rnd() * 0.45,
    o: 0.25 + rnd() * 0.45,
    tw: i % 6 === 0, // každá šestá se jemně třpytí
    d: -rnd() * 4,
  }))
}

type Phase = 'ready' | 'play' | 'done'

export default function Apples({ onDone }: StationProps) {
  const kids = useMemo(() => getKids(), [])
  const share = useMemo(() => shares(kids), [kids])
  const sky = useMemo(skyStars, [])
  const [phase, setPhase] = useState<Phase>('ready')
  const [round, setRound] = useState<Round>(() => makeRound(0))
  const [wrong, setWrong] = useState<string[]>([])
  const [joined, setJoined] = useState(false)
  const [gone, setGone] = useState(false)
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

  // rozvržení: souhvězdí nahoře na obloze, dole na prkénku půlka vlevo a tři na výběr
  const BH = vp.h * 0.4
  const BW = Math.min(BH * 1.25, vp.w * 0.8)
  const BL = vp.w / 2 - BW / 2
  const BT = vp.h * 0.15
  const starPos = (id: string) => ({ x: BL + STAR[id][0] * BW, y: BT + STAR[id][1] * BH })
  const d = Math.min(vp.h * 0.23, vp.w * 0.14)
  const rowY = vp.h * 0.79
  const refPos = { x: vp.w * 0.2, y: rowY }
  const candPos = (i: number) => ({ x: vp.w * (0.47 + i * 0.165), y: rowY })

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
      const f = 880 * 2 ** (scale[i % scale.length] / 12)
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

  const tap = (c: Round['cands'][number]) => {
    if (phase !== 'play' || busy.current || wrong.includes(c.key)) return
    if (!c.ok) {
      sfx.nope()
      setWrong((w) => [...w, c.key])
      return
    }
    // správně! půlka přijede k té první, spojí se a jadérka vyletí na nebe
    busy.current = true
    setJoined(true)
    sfx.sparkle()
    const n = share[found]
    const nextFound = found + 1
    later(() => {
      setGone(true)
      const land = launch(n, refPos.x, refPos.y)
      later(() => {
        setFound(nextFound)
        if (nextFound >= kids) {
          setPhase('done')
          sfx.cheer()
        } else {
          later(() => {
            setRound(makeRound(nextFound))
            setWrong([])
            setJoined(false)
            setGone(false)
            busy.current = false
          }, 300)
        }
      }, land + 200)
    }, 550)
  }

  const halfBox = (p: { x: number; y: number }, i: number): CSSProperties => ({
    left: p.x - d / 2,
    top: p.y - d / 2,
    width: d,
    height: d,
    animationDelay: `${i * 0.1}s`,
  })

  return (
    <div className="layer v-bg z-apples" style={{ backgroundImage: 'url(/img/zvyky/jablka-pozadi.webp)' }}>
      {/* slabé hvězdičky na obloze */}
      <div className="z-sky">
        {sky.map((s, i) => (
          <span key={i} className={s.tw ? 'tw' : undefined} style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.s}vmin`, height: `${s.s}vmin`, opacity: s.o, animationDelay: `${s.d}s` }} />
        ))}
      </div>

      {/* souhvězdí: jemná záře, čáry a hvězdy (zpočátku neviditelné) */}
      <div className={'z-constel' + (phase === 'done' ? ' done' : '')}>
        <div className="z-aura" style={{ left: BL + BW / 2, top: BT + BH * 0.5, width: BW * 1.1, height: BH * 1.1 }} />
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

      {phase === 'play' && (
        <>
          {/* půlka, ke které hledáme druhou */}
          <div key={round.ref.key} className={'z-half ref' + (joined ? ' join' : '') + (gone ? ' gone' : '')} style={halfBox(refPos, 0)}>
            <HalfImg h={round.ref} />
          </div>
          <span key={round.ref.key + 'q'} className={'z-apple-arrow' + (joined ? ' gone' : '')} style={{ left: (refPos.x + candPos(0).x) / 2 - d * 0.04, top: rowY }} />
          {/* tři půlky na výběr */}
          {round.cands.map((c, i) => {
            const p = candPos(i)
            const isWrong = wrong.includes(c.key)
            const st = halfBox(p, i + 1)
            if (joined && c.ok) st.transform = `translate(${refPos.x - p.x + d * 0.55}px, 0)`
            return (
              <button
                key={c.key}
                className={'z-half' + (isWrong ? ' wrong dim' : '') + (joined && c.ok ? ' join' : '') + (gone || (joined && !c.ok) ? ' gone' : '')}
                style={st}
                onClick={() => tap(c)}
                disabled={isWrong}
              >
                <HalfImg h={c} />
              </button>
            )
          })}
        </>
      )}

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
            <p className="subtitle">Na Štědrý večer rozkrojíme jablíčko napříč – a uvnitř se schovává hvězdička! Pomozte každé půlce najít tu druhou. Jadérka pak vyletí na nebe…</p>
          </>
        )}
        {phase === 'play' && (
          <>
            <h1 className="title v-title z-small-title">Která půlka k ní patří?</h1>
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
