import { useEffect, useRef, useState } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { magicWaltz, xmasAmbient } from '../../audio/songs'
import { useCanvasLoop } from '../../components/useCanvasLoop'
import type { StationProps } from '../../components/GameShell'
import './vanoce.css'

// Děti foukají do tabule a vítr přivává do lesa čím dál víc sněhu.
const BLOW_SECONDS = 40
const GUST_EVERY = 3.5
const IMG = '/img/vanoce'
/** Fáze lesa od holého po zasněžený – postupně se prolínají, jak děti foukají. */
const STAGES = ['les', 'les-snih-1', 'les-snih-2', 'les-snih']

const smooth = (x: number) => x * x * (3 - 2 * x)

type Flake = { x: number; y: number; vx: number; vy: number; r: number; ph: number }

let FLAKE: HTMLCanvasElement | null = null
function flakeSprite() {
  if (!FLAKE) {
    FLAKE = document.createElement('canvas')
    FLAKE.width = FLAKE.height = 32
    const g = FLAKE.getContext('2d')!
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    gr.addColorStop(0, 'rgba(255,255,255,1)')
    gr.addColorStop(0.45, 'rgba(240,248,255,0.85)')
    gr.addColorStop(1, 'rgba(220,235,255,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, 32, 32)
  }
  return FLAKE
}

export default function SnowForest({ onDone }: StationProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const layers = useRef<(HTMLImageElement | null)[]>([])
  const [phase, setPhase] = useState<'ready' | 'blow' | 'done'>('ready')
  const [secs, setSecs] = useState(0)
  const st = useRef({ t: 0, t0: 0, nextGust: 1, gust: 0, phase: 'ready' as typeof phase, lastSec: -1, acc: 0, flakes: [] as Flake[] })
  st.current.phase = phase

  useEffect(() => {
    setMusicVolume(0.3)
    music.play(xmasAmbient)
    for (const n of STAGES) new Image().src = `${IMG}/${n}.webp`
    new Image().src = `${IMG}/moroz-radost.webp`
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  useCanvasLoop(
    ref,
    (g, w, h, dt, now, quality) => {
      const s = st.current
      if (s.phase === 'blow') {
        // podle skutečných hodin – i na pomalé tabuli trvá foukání přesně BLOW_SECONDS
        if (!s.t0) s.t0 = now
        s.t = now - s.t0
        if (s.t >= s.nextGust && s.t < BLOW_SECONDS - 1) {
          s.nextGust += GUST_EVERY
          s.gust = 1
          sfx.whoosh(0.8)
        }
        const sec = Math.floor(s.t)
        if (sec !== s.lastSec) {
          s.lastSec = sec
          setSecs(sec)
          setMusicVolume(0.3 + 0.45 * smooth(Math.min(1, s.t / BLOW_SECONDS)))
        }
        if (s.t >= BLOW_SECONDS) {
          s.phase = 'done'
          setPhase('done')
          sfx.tada()
        }
      }
      const I = s.phase === 'ready' ? 0.02 : s.phase === 'blow' ? 0.04 + 0.96 * smooth(Math.min(1, s.t / BLOW_SECONDS)) : 1
      s.gust *= Math.pow(0.35, dt)

      // fáze lesa se postupně prolínají: každá další se objeví přes předchozí
      const segs = STAGES.length - 1
      layers.current.forEach((el, j) => {
        if (el && j > 0) el.style.opacity = String(smooth(Math.min(1, Math.max(0, I * segs - (j - 1)))))
      })

      // nové vločky přilétají zleva (a při závanu jich je mnohem víc)
      const k = h / 800
      const wind = (170 + 620 * I) * (1 + 1.9 * s.gust) * k
      s.acc += dt * (14 + 620 * I + 1000 * s.gust * (0.3 + I)) * quality
      while (s.acc > 1) {
        s.acc--
        const fromTop = Math.random() < 0.35
        s.flakes.push({
          x: fromTop ? Math.random() * w : -20,
          y: fromTop ? -20 : Math.random() * h,
          vx: 0.6 + Math.random() * 0.9,
          vy: (30 + Math.random() * 70) * k,
          r: (2 + Math.random() * 6) * k * (Math.random() < 0.15 ? 1.8 : 1),
          ph: Math.random() * 6,
        })
      }
      g.clearRect(0, 0, w, h)
      const spr = flakeSprite()
      const keep: Flake[] = []
      for (const f of s.flakes) {
        f.ph += dt * 2
        f.x += (f.vx * wind + Math.sin(f.ph) * 30 * k) * dt
        f.y += (f.vy + Math.cos(f.ph * 0.7) * 20 * k) * dt
        if (f.x > w + 30 || f.y > h + 30) continue
        keep.push(f)
        const d = f.r * 2
        g.drawImage(spr, f.x - f.r, f.y - f.r, d, d)
      }
      s.flakes = keep

      // vánice: při závanu se vzduch zamlží bílým oparem, který se valí zleva
      const fog = 0.08 * I + 0.3 * s.gust * (0.4 + I)
      if (fog > 0.01) {
        const gr = g.createLinearGradient(0, 0, w, h * 0.3)
        gr.addColorStop(0, `rgba(235,244,255,${fog})`)
        gr.addColorStop(0.6, `rgba(235,244,255,${fog * 0.45})`)
        gr.addColorStop(1, 'rgba(235,244,255,0)')
        g.fillStyle = gr
        g.fillRect(0, 0, w, h)
      }
    },
    { maxPixels: 900_000 },
  )

  const start = () => {
    st.current.t = 0
    st.current.t0 = 0
    st.current.nextGust = 0.6
    // ruský Trepak z Louskáčku (soubor), jinak náhradní kouzelný valčík
    music.play(magicWaltz, { key: 'trepak' })
    setPhase('blow')
  }

  const pct = Math.min(100, (secs / BLOW_SECONDS) * 100)

  return (
    <div className="layer">
      <div className="layer" style={{ background: '#0c1630' }} />
      {STAGES.map((n, j) => (
        <img
          key={n}
          ref={(el) => (layers.current[j] = el)}
          className="layer v-cover"
          src={`${IMG}/${n}.webp`}
          alt=""
          draggable={false}
          style={{ opacity: j ? 0 : 1 }}
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
      ))}
      <canvas ref={ref} className="layer" style={{ width: '100%', height: '100%', pointerEvents: 'none' }} />

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Zasněžený les</h1>
            <p className="subtitle">Foukejte do kouzelné tabule a přivějte Dědovi Mrázovi sníh!</p>
          </>
        )}
        {phase === 'blow' && <h1 className="title v-title blow-text">Foukejte!</h1>}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Les je zasněžený!</h1>
            <p className="subtitle">Děda Mráz vám moc děkuje. To byla ale pořádná vánice!</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto', marginTop: '10vmin' }} onClick={start}>
            Foukat!
          </button>
        </div>
      )}
      {phase === 'blow' && (
        <div className="progress">
          <i style={{ clipPath: `inset(0 ${100 - pct * 0.86 - 7}% 0 0)` }} />
          <b style={{ left: `${7 + pct * 0.86}%` }}>
            <img src="/img/ui/star.webp" alt="" />
          </b>
        </div>
      )}
      {phase === 'done' && (
        <>
          <img className="v-moroz-happy" src={`${IMG}/moroz-radost.webp`} alt="Děda Mráz" draggable={false} />
          <button className="big-btn green next-btn" onClick={onDone}>
            Dál
          </button>
        </>
      )}
    </div>
  )
}
