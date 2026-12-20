import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ambience, music, setMusicVolume, sfx } from '../../audio/engine'
import { bakingSong } from '../../audio/places'
import type { StationProps } from '../../components/GameShell'
import OBRYSY from './obrysy.json'
import { preload, useCover } from './cover'
import { getKids } from './kids'
import './zvyky.css'

// Vykrajování perníčků: počet dětí se zadal na začátku hry. Každé dítě prstem obtáhne tvar
// na vyváleném těstě, perníček se vykrojí a přeletí na plech. Nakonec plech zajede do pece,
// perníčky se upečou a samy se nazdobí polevou.

const IMG = '/img/zvyky'
const BG_W = 1672
const BG_H = 941
/** Dvířka pece v obrázku kuchyně (0..1). */
const OVEN = { x: 0.883, y: 0.387 }

type Shape = { id: keyof typeof OBRYSY; name: string }
export const SHAPES: Shape[] = [
  { id: 'hvezda', name: 'Hvězda' },
  { id: 'srdce', name: 'Srdíčko' },
  { id: 'stromek', name: 'Stromeček' },
  { id: 'zvonek', name: 'Zvoneček' },
  { id: 'panacek', name: 'Perníkový panáček' },
  { id: 'mesic', name: 'Měsíček' },
  { id: 'andel', name: 'Andílek' },
  { id: 'domecek', name: 'Domeček' },
  { id: 'rukavice', name: 'Rukavička' },
  { id: 'vlocka', name: 'Vločka' },
]

/** Kolik obrysu musí dítě obtáhnout (zbytek odpustíme – jsou to malé děti). */
const NEED = 0.8

type Phase = 'ready' | 'cut' | 'bake' | 'show' | 'done'
type TrayMode = 'side' | 'oven' | 'show'

const shapeOf = (i: number) => SHAPES[i % SHAPES.length]

export default function Cookies({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [kids] = useState(getKids)
  const [child, setChild] = useState(0)
  const [cut, setCut] = useState<'trace' | 'lift' | 'fly'>('trace')
  const [tray, setTray] = useState<Shape[]>([])
  const [trayMode, setTrayMode] = useState<TrayMode>('side')
  const [baked, setBaked] = useState(false)
  const [iced, setIced] = useState(false)
  const [progress, setProgress] = useState(0)
  const { vw, vh, map } = useCover(BG_W, BG_H)

  useEffect(() => {
    setMusicVolume(0.4)
    music.play(bakingSong)
    preload([
      `${IMG}/testo.webp`,
      `${IMG}/plech.webp`,
      ...SHAPES.flatMap((s) => [`${IMG}/pernik/syrove/${s.id}.webp`, `${IMG}/pernik/${s.id}.webp`, `${IMG}/pernik/zdobene/${s.id}.webp`]),
    ])
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  const startCut = () => {
    sfx.sparkle()
    setChild(0)
    setTray([])
    setCut('trace')
    setPhase('cut')
  }

  // ---------- plech ----------
  const cols = Math.max(1, Math.ceil(Math.sqrt(Math.max(kids, 1) * 1.5)))
  const rows = Math.max(1, Math.ceil(Math.max(kids, 1) / cols))
  const slotRefs = useRef<(HTMLDivElement | null)[]>([])

  // Plech je v rozložení vždy velký uprostřed; do strany a do pece se jen posouvá a zmenšuje (transform = levné i pro slabou tabuli).
  const trayCx = vw * 0.5
  const trayCy = vh * 0.55
  const [ox, oy] = map(OVEN.x, OVEN.y)
  const trayStyle: CSSProperties = {
    transform:
      trayMode === 'side'
        ? `translate(${vw * 0.15 - trayCx}px, ${vh * 0.74 - trayCy}px) scale(0.34)`
        : trayMode === 'oven'
          ? `translate(${ox - trayCx}px, ${oy - trayCy}px) scale(0.1)`
          : 'none',
    opacity: trayMode === 'oven' ? 0 : 1,
  }

  // ---------- obtahování ----------
  const shape = shapeOf(child)
  const ob = OBRYSY[shape.id]
  const layerRef = useRef<HTMLDivElement>(null)
  const goldRef = useRef<SVGPathElement>(null)
  const tr = useRef({ covered: new Uint8Array(ob.pts.length), count: 0, last: {} as Record<number, [number, number]>, rect: null as DOMRect | null, done: false })

  // nový tvar = vynulovat obtahování
  useEffect(() => {
    tr.current = { covered: new Uint8Array(ob.pts.length), count: 0, last: {}, rect: null, done: false }
    goldRef.current?.setAttribute('d', '')
    setProgress(0)
  }, [child, ob.pts.length])

  const side = Math.min(vh * 0.36, vw * 0.28) // velikost perníčku na těstě
  const fitK = side / Math.max(ob.w, ob.h)
  const boxW = ob.w * fitK
  const boxH = ob.h * fitK
  const doughCx = vw * 0.55
  const doughCy = vh * 0.66

  const goldPath = () => {
    const { covered } = tr.current
    const n = covered.length
    // začít za nějakým neobtaženým bodem – jinak by cesta začínala „L“ a prohlížeč
    // by nenakreslil vůbec nic (stávalo se, když dítě obtáhlo místo, kde obrys začíná)
    const gap = covered.indexOf(0)
    const start = gap < 0 ? 0 : gap
    let d = ''
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n
      if (!covered[i]) continue
      const first = d === '' || !covered[(i - 1 + n) % n]
      const [x, y] = ob.pts[i]
      d += `${first ? 'M' : 'L'}${(x * ob.w).toFixed(1)} ${(y * ob.h).toFixed(1)}`
    }
    return d
  }

  const finishCut = () => {
    const t = tr.current
    if (t.done) return
    t.done = true
    t.covered.fill(1)
    goldRef.current?.setAttribute('d', goldPath() + 'Z')
    sfx.sparkle()
    setCut('lift')
    setTimeout(() => {
      setCut('fly')
      sfx.whoosh(0.5)
    }, 900)
    setTimeout(() => {
      sfx.pop(0.9)
      setTray((tt) => [...tt, shape])
      if (child + 1 >= kids) {
        setChild(child + 1)
        setTimeout(bake, 900)
      } else {
        setChild(child + 1)
        setCut('trace')
      }
    }, 1750)
  }

  const onMove = (e: React.PointerEvent) => {
    const t = tr.current
    if (t.done || cut !== 'trace' || phase !== 'cut') return
    if (e.type === 'pointermove' && !(e.buttons || e.pointerType === 'touch')) return
    // poloha se počítá z vrstvy, která se nehýbe (perníček se po odletu na plech
    // ještě chvíli vrací, jeho vlastní obdélník by byl posunutý)
    if (!t.rect) t.rect = layerRef.current!.getBoundingClientRect()
    const r = t.rect
    const x = ((e.clientX - r.left - (doughCx - boxW / 2)) / boxW) * ob.w
    const y = ((e.clientY - r.top - (doughCy - boxH / 2)) / boxH) * ob.h
    const tol = Math.max(ob.w, ob.h) * 0.13
    const prev = e.type === 'pointerdown' ? undefined : t.last[e.pointerId]
    t.last[e.pointerId] = [x, y]
    // mezi dvěma polohami prstu se kontroluje i cesta (slabá tabule posílá málo bodů)
    const [px, py] = prev ?? [x, y]
    const dist = Math.hypot(x - px, y - py)
    const steps = Math.min(30, Math.max(1, Math.ceil(dist / (tol * 0.5))))
    let added = 0
    for (let s = 0; s <= steps; s++) {
      const qx = px + ((x - px) * s) / steps
      const qy = py + ((y - py) * s) / steps
      for (let i = 0; i < ob.pts.length; i++) {
        if (t.covered[i]) continue
        if (Math.hypot(ob.pts[i][0] * ob.w - qx, ob.pts[i][1] * ob.h - qy) < tol) {
          t.covered[i] = 1
          added++
        }
      }
    }
    if (!added) return
    const before = Math.floor((t.count / ob.pts.length) * 10)
    t.count += added
    const p = t.count / ob.pts.length
    goldRef.current?.setAttribute('d', goldPath())
    if (Math.floor(p * 10) > before) {
      sfx.pop(0.8 + p * 0.6)
      setProgress(p)
    }
    if (p >= NEED) finishCut()
  }
  const onUp = (e: React.PointerEvent) => {
    delete tr.current.last[e.pointerId]
    tr.current.rect = null
  }

  // let perníčku z těsta na jeho místo na plechu
  const flyStyle = (): CSSProperties => {
    if (cut !== 'fly') return {}
    const slot = slotRefs.current[child]?.getBoundingClientRect()
    if (!slot) return { opacity: 0 }
    const k = Math.min(slot.width / boxW, slot.height / boxH)
    return {
      transform: `translate(${slot.left + slot.width / 2 - doughCx}px, ${slot.top + slot.height / 2 - doughCy}px) scale(${k})`,
    }
  }

  // ---------- pečení a zdobení ----------
  const bake = () => {
    setPhase('bake')
    setTrayMode('oven')
    sfx.whoosh(0.6)
    const stop = ambience('fire', 0.22)
    setTimeout(() => {
      stop()
      setBaked(true)
      sfx.ding()
      setTrayMode('show')
      setPhase('show')
    }, 6500)
    setTimeout(() => {
      setIced(true)
      sfx.sparkle()
      setTimeout(() => sfx.sparkle(), 700)
      setTimeout(() => sfx.sparkle(), 1400)
    }, 9300)
    setTimeout(() => {
      sfx.cheer()
      setPhase('done')
    }, 9300 + Math.min(4000, kidsRef.current * 110) + 900)
  }
  const kidsRef = useRef(0)
  kidsRef.current = kids

  const slots = useMemo(() => Array.from({ length: Math.max(kids, 1) }, (_, i) => i), [kids])

  return (
    <div className="layer v-bg z-kitchen" style={{ backgroundImage: `url(${IMG}/kuchyne.webp)` }}>
      {/* žár v peci */}
      <div className={'z-oven-glow' + (phase === 'bake' ? ' on' : '')} style={{ left: ox, top: oy }} />

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Vykrajování perníčků</h1>
            <p className="subtitle">Každý si vykrojí jeden perníček – prstem obtáhne tvar na těstě.</p>
          </>
        )}
        {phase === 'cut' && child < kids && (
          <>
            <h1 key={child} className="title v-title v-route">
              {shape.name}
            </h1>
            <p className="subtitle">
              Perníček {child + 1} z {kids} – obtáhni prstem tvar na těstě
            </p>
          </>
        )}
        {phase === 'bake' && (
          <>
            <h1 className="title v-title">Perníčky se pečou…</h1>
            <div className="z-bake-bar">
              <i />
            </div>
          </>
        )}
        {phase === 'show' && <h1 className="title v-title">Upečeno! Teď je nazdobíme.</h1>}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Perníčky jsou hotové!</h1>
            <p className="subtitle">Upekli jste {kids} voňavých perníčků. Dobrou chuť!</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto', marginTop: '20vh' }} onClick={startCut}>
            Start ({kids} {kids >= 5 ? 'dětí' : kids >= 2 ? 'děti' : 'dítě'})
          </button>
        </div>
      )}

      {/* těsto s obrysem */}
      {phase === 'cut' && child < kids && (
        <div ref={layerRef} className="layer z-trace-layer" onPointerDown={onMove} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="z-dough" style={{ left: doughCx, top: doughCy, width: side * 1.75, height: side * 1.3 }} />
          <div
            className={'z-cutbox ' + cut}
            style={{ left: doughCx - boxW / 2, top: doughCy - boxH / 2, width: boxW, height: boxH, ...flyStyle() }}
          >
            <img className="z-raw" src={`${IMG}/pernik/syrove/${shape.id}.webp`} alt="" draggable={false} />
            {/* obrys zvlášť: „dýchá“ průhledností celého <svg> (to zvládne grafická karta),
                překreslovat čárkování v každém snímku by slabou tabuli brzdilo */}
            <svg viewBox={`0 0 ${ob.w} ${ob.h}`} className="z-outline z-dash-svg">
              <polygon
                className="z-dash"
                points={ob.pts.map(([x, y]) => `${(x * ob.w).toFixed(1)},${(y * ob.h).toFixed(1)}`).join(' ')}
                strokeWidth={Math.max(ob.w, ob.h) * 0.022}
              />
            </svg>
            <svg viewBox={`0 0 ${ob.w} ${ob.h}`} className="z-outline">
              <path ref={goldRef} className="z-gold" strokeWidth={Math.max(ob.w, ob.h) * 0.04} />
            </svg>
          </div>
          <div className="z-progress">
            <i style={{ transform: `scaleX(${progress})` }} />
          </div>
          {cut === 'trace' && (
            <button className="z-skip" onClick={finishCut} title="Vykrojit (pro paní učitelku)">
              Vykrojit
            </button>
          )}
        </div>
      )}

      {/* plech */}
      {phase !== 'ready' && (
        <div className={'z-tray-wrap' + (baked ? ' baked' : '') + (iced ? ' iced' : '')} style={trayStyle}>
          <div className="z-tray" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
            {slots.map((i) => {
              const s = tray[i]
              return (
                <div key={i} className="z-slot" ref={(el) => {
                  slotRefs.current[i] = el
                }}>
                  {s && (
                    <div className="z-cookie" style={{ transitionDelay: `${i * 0.11}s` }}>
                      <img className="z-c-raw" src={`${IMG}/pernik/syrove/${s.id}.webp`} alt="" draggable={false} />
                      <img className="z-c-baked" src={`${IMG}/pernik/${s.id}.webp`} alt="" draggable={false} />
                      <img
                        className="z-c-iced"
                        style={{ transitionDelay: `${Math.min(4, kids * 0.11) * (i / Math.max(1, kids))}s` }}
                        src={`${IMG}/pernik/zdobene/${s.id}.webp`}
                        alt=""
                        draggable={false}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {phase === 'cut' && child >= 1 && child < kids && (
        <button className="big-btn small z-to-oven" onClick={bake}>
          Do pece
        </button>
      )}

      {phase === 'done' && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}

