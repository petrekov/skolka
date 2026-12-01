import { useEffect, useRef, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { ambient, magicWaltz } from '../../audio/songs'
import { useCanvasLoop } from '../../components/useCanvasLoop'
import { FireSim } from './fireSim'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const BLOW_SECONDS = 40
const GUST_EVERY = 3.5
// poloha ohniště v obrázku (poměr šířky/výšky obrázku)
const PIT_X = 0.5
const PIT_Y = 0.655
const PIT_W = 0.35

const smooth = (x: number) => x * x * (3 - 2 * x)

export default function Fire({ onDone }: StationProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const sim = useRef(new FireSim())
  const bg = useRef(Object.assign(new Image(), { src: '/img/ui/ohniste.webp' }))
  const [phase, setPhase] = useState<'ready' | 'blow' | 'done'>('ready')
  const [secs, setSecs] = useState(0)
  const shade = useRef<HTMLDivElement>(null)
  const st = useRef({ t: 0, t0: 0, nextGust: 1, phase: 'ready' as typeof phase, crackleAcc: 0, lastSec: -1 })
  st.current.phase = phase

  useEffect(() => {
    music.play(ambient)
    return () => music.stop()
  }, [])

  useCanvasLoop(
    ref,
    (g, w, h, dt, now, quality) => {
      const s = st.current
      const fire = sim.current
      fire.density = quality
      if (s.phase === 'blow') {
        // podle skutečných hodin – i když tabule nestíhá, trvá to přesně BLOW_SECONDS
        if (!s.t0) s.t0 = now
        s.t = now - s.t0
        if (s.t >= s.nextGust && s.t < BLOW_SECONDS - 1) {
          s.nextGust += GUST_EVERY
          fire.gust()
          sfx.whoosh(0.8)
        }
        const sec = Math.floor(s.t)
        if (sec !== s.lastSec) {
          s.lastSec = sec
          setSecs(sec)
          music.setTempo(0.85 + 0.55 * fire.intensity)
        }
        if (s.t >= BLOW_SECONDS) {
          s.phase = 'done'
          setPhase('done')
          sfx.tada()
        }
      }
      const I = s.phase === 'ready' ? 0.03 : s.phase === 'blow' ? 0.03 + 0.97 * smooth(Math.min(1, s.t / BLOW_SECONDS)) : 1
      fire.intensity = I
      fire.update(dt)

      // praskání
      s.crackleAcc += dt * (0.5 + 12 * I)
      if (s.crackleAcc > 1) {
        s.crackleAcc = 0
        if (Math.random() < 0.8) sfx.crackle(0.3 + 0.7 * I)
      }

      // Pozadí je obyčejný <img> pod plátnem (ostré i na velké tabuli), plátno kreslí jen oheň
      // v nižším rozlišení. Poloha ohniště se počítá stejně jako object-fit: cover.
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      g.clearRect(0, 0, w, h)
      const img = bg.current
      let cx = w / 2
      let cy = h * 0.65
      let pitW = w * 0.35
      if (img.complete && img.naturalWidth) {
        const k = Math.max(w / img.naturalWidth, h / img.naturalHeight)
        const iw = img.naturalWidth * k
        const ih = img.naturalHeight * k
        cx = (w - iw) / 2 + iw * PIT_X
        cy = (h - ih) / 2 + ih * PIT_Y
        pitW = iw * PIT_W
      }
      // dokud oheň nehoří, je jeskyně potemnělá
      if (shade.current) shade.current.style.opacity = String(0.55 * (1 - Math.min(1, I * 1.3)))
      const scale = pitW / 330
      fire.draw(g, cx, cy, scale)
    },
    { maxPixels: 700_000 },
  )

  const start = () => {
    st.current.t = 0
    st.current.t0 = 0
    st.current.nextGust = 0.6
    // kouzelný valčík, zrychluje s rozhořívajícím se ohněm
    music.play(magicWaltz)
    music.setTempo(0.85)
    setPhase('blow')
  }

  const pct = Math.min(100, (secs / BLOW_SECONDS) * 100)

  return (
    <div className="layer">
      <div className="layer" style={{ background: '#12060c' }} />
      <img className="layer" src="/img/ui/ohniste.webp" alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <div ref={shade} className="layer" style={{ background: 'rgb(8,2,10)', opacity: 0.55 }} />
      <canvas ref={ref} className="layer" style={{ width: '100%', height: '100%' }} />

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title">Čertovský oheň v pekle</h1>
            <p className="subtitle">Foukejte do kouzelné tabule – oheň ožije u Lucifera!</p>
          </>
        )}
        {phase === 'blow' && (
          <h1 className="title blow-text">
            Foukejte!
          </h1>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title done-badge">
              Oheň v pekle hoří!
            </h1>
            <p className="subtitle">Lucifer vám děkuje. To byl ale silný vítr!</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn" style={{ pointerEvents: 'auto', marginTop: '10vmin' }} onClick={start}>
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
        <button className="big-btn next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}

