import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { xmasAmbient } from '../../audio/songs'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle } from './cover'
import './zvyky.css'

// Prostírání pro jednoho navíc: na Štědrý den se prostírá i pro nečekaného hosta.
// Uprostřed stolu je prázdné místo a kolem leží věci. Kam patří další věc, to na stole
// zlatě bliká – děti klepnou na správný předmět a ten sám přeletí na své místo.
// Žádné tahání (na slabé tabuli se seká), jen klepnutí.

const IMG = '/img/zvyky/stul'

/** Rozměry obrázků (kvůli poměru stran). */
const DIM: Record<string, [number, number]> = {
  talir: [336, 337],
  vidlicka: [69, 356],
  nuz: [61, 359],
  lzice: [111, 359],
  sklenice: [253, 263],
  ubrousek: [227, 318],
  'salat-misa': [338, 342],
  salat: [264, 239],
  kapr: [346, 224],
  oplatka: [297, 296],
  vanocka: [345, 238],
  svicka: [242, 248],
}

/**
 * Kroky prostírání. x, y = poloha vůči středu talíře v jednotkách U (≈ průměr talíře),
 * size = delší strana v U. `src` = na který předmět kolem stolu se klepe (salát se nandává z mísy).
 */
type Step = { id: string; src: string; label: string; x: number; y: number; size: number; rot?: number }
const STEPS: Step[] = [
  { id: 'talir', src: 'talir', label: 'Talíř', x: 0, y: 0, size: 1 },
  { id: 'vidlicka', src: 'vidlicka', label: 'Vidlička', x: -0.68, y: 0, size: 0.95 },
  { id: 'nuz', src: 'nuz', label: 'Nůž', x: 0.66, y: 0, size: 0.95 },
  { id: 'lzice', src: 'lzice', label: 'Lžíce', x: 0.9, y: 0, size: 0.95 },
  { id: 'ubrousek', src: 'ubrousek', label: 'Ubrousek', x: -1.1, y: 0.05, size: 0.7, rot: -6 },
  { id: 'sklenice', src: 'sklenice', label: 'Sklenička s pitím', x: 0.92, y: -0.72, size: 0.5 },
  { id: 'salat', src: 'salat-misa', label: 'Bramborový salát', x: 0.14, y: 0.1, size: 0.45 },
  { id: 'kapr', src: 'kapr', label: 'Kapr', x: -0.16, y: -0.1, size: 0.44, rot: -10 },
  { id: 'oplatka', src: 'oplatka', label: 'Oplatka', x: -0.62, y: -0.72, size: 0.4 },
  { id: 'vanocka', src: 'vanocka', label: 'Vánočka', x: 0.02, y: -0.78, size: 0.5 },
  { id: 'svicka', src: 'svicka', label: 'Svíčka', x: -1.12, y: -0.72, size: 0.42 },
]
const SOURCES = [...new Set(STEPS.map((s) => s.src))]
/** Místa kolem stolu (podíl obrazovky), kam se předměty na začátku rozloží. */
const SPOTS: [number, number][] = [
  [0.08, 0.32], [0.19, 0.3], [0.08, 0.56], [0.19, 0.58], [0.08, 0.81], [0.19, 0.83],
  [0.77, 0.3], [0.88, 0.32], [0.77, 0.58], [0.88, 0.56], [0.77, 0.83], [0.88, 0.81],
]

type Phase = 'ready' | 'play' | 'done'

/** Rozměr obrázku tak, aby delší strana měla `long` px. */
function boxOf(id: string, long: number) {
  const [w, h] = DIM[id]
  const k = long / Math.max(w, h)
  return { w: w * k, h: h * k }
}

/** Prvek, který se vykreslí rovnou na cílovém místě, ale přiletí z `from` (jeden CSS přechod – levné). */
function FlyIn({ from, children, onLand }: { from: string; children: ReactNode; onLand?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.style.transition = 'none'
    el.style.transform = from
    void el.offsetWidth // vynutí výchozí polohu před přechodem
    el.style.transition = ''
    el.style.transform = 'none'
    const t = setTimeout(() => onLand?.(), 750)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={ref} className="z-fly">
      {children}
    </div>
  )
}

export default function Table({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState<{ src: string; n: number } | null>(null)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const spotOf = useMemo(() => {
    const order = shuffle(SPOTS.map((_, i) => i))
    return Object.fromEntries(SOURCES.map((s, i) => [s, SPOTS[order[i]]])) as Record<string, [number, number]>
  }, [])
  const fromRef = useRef<Record<number, string>>({})

  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    preload([...Object.keys(DIM).map((d) => `${IMG}/${d}.webp`), ...STEPS.map((s) => `${IMG}/obrys/${s.id}.webp`)])
    setMusicVolume(0.4)
    music.play(xmasAmbient)
    return () => {
      window.removeEventListener('resize', on)
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  const U = Math.min(vp.h * 0.3, vp.w * 0.17)
  const cx = vp.w * 0.485
  const cy = vp.h * 0.56
  const srcLong = Math.min(vp.w * 0.105, vp.h * 0.19)
  const used = new Set(STEPS.slice(0, step).map((s) => s.src))
  const cur = STEPS[step]

  const targetStyle = (s: Step): CSSProperties => {
    const b = boxOf(s.id, s.size * U)
    return { left: cx + s.x * U - b.w / 2, top: cy + s.y * U - b.h / 2, width: b.w, height: b.h, rotate: s.rot ? `${s.rot}deg` : undefined }
  }

  const tap = (src: string) => {
    if (phase !== 'play' || !cur) return
    if (src !== cur.src) {
      sfx.nope()
      setWrong({ src, n: Date.now() })
      return
    }
    // odkud předmět přiletí: střed zdroje → střed cíle, zmenšení podle velikostí
    const [sx, sy] = spotOf[src]
    const t = boxOf(cur.id, cur.size * U)
    const fromB = boxOf(src === 'salat-misa' ? 'salat' : src, srcLong)
    const dx = sx * vp.w - (cx + cur.x * U)
    const dy = sy * vp.h - (cy + cur.y * U)
    fromRef.current[step] = `translate(${dx}px, ${dy}px) scale(${fromB.w / t.w})`
    sfx.whoosh(0.3)
    const n = step + 1
    setStep(n)
    if (n >= STEPS.length) {
      setTimeout(() => {
        setPhase('done')
        sfx.cheer()
      }, 1100)
      setTimeout(() => sfx.knock(), 2600)
    }
  }

  return (
    <div className={'layer v-bg z-table' + (phase === 'done' ? ' z-table-done' : '')} style={{ backgroundImage: 'url(/img/zvyky/stul.webp)' }}>
      {/* zlatě blikající místo, kam patří další věc */}
      {phase === 'play' && cur && (
        <div key={step} className="z-ghost" style={targetStyle(cur)}>
          <span className="z-ghost-ring" />
          <img src={`${IMG}/obrys/${cur.id}.webp`} alt="" draggable={false} />
        </div>
      )}

      {/* co už je prostřeno */}
      {STEPS.slice(0, step).map((s, i) => (
        <div key={s.id} className="z-placed" style={targetStyle(s)}>
          <FlyIn from={fromRef.current[i] ?? 'none'} onLand={() => sfx.pop(0.9 + i * 0.05)}>
            <img src={`${IMG}/${s.id}.webp`} alt={s.label} draggable={false} />
          </FlyIn>
        </div>
      ))}

      {/* předměty kolem stolu */}
      {phase !== 'done' &&
        SOURCES.map((src) => {
          const gone = used.has(src) && src !== 'salat-misa'
          if (gone) return null
          const [sx, sy] = spotOf[src]
          const b = boxOf(src, srcLong)
          const isWrong = wrong?.src === src
          return (
            <button
              key={src + (isWrong ? wrong.n : '')}
              className={'z-item' + (isWrong ? ' wrong' : '') + (used.has(src) ? ' spent' : '')}
              style={{ left: sx * vp.w - b.w / 2, top: sy * vp.h - b.h / 2, width: b.w, height: b.h }}
              onClick={() => tap(src)}
              disabled={phase !== 'play'}
            >
              <img src={`${IMG}/${src}.webp`} alt="" draggable={false} />
            </button>
          )
        })}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Prostírání pro jednoho navíc</h1>
            <p className="subtitle">Na Štědrý den prostíráme i pro nečekaného hosta. Co patří na zlatě svítící místo?</p>
          </>
        )}
        {phase === 'play' && cur && (
          <h1 key={step} className="title v-title v-route z-small-title">
            {cur.label}
          </h1>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Prostřeno!</h1>
            <p className="subtitle">Místo pro nečekaného hosta je připravené. Ťuk, ťuk – kdopak to asi přijde?</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto' }} onClick={() => setPhase('play')}>
            Prostírat!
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
