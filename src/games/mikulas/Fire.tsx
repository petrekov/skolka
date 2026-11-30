import { useEffect, useRef, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { fireDrums } from '../../audio/songs'
import { useCanvasLoop } from '../../components/useCanvasLoop'
import { drawFirePit, FireSim } from './fireSim'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const BLOW_SECONDS = 60
const GUST_EVERY = 3.5

const smooth = (x: number) => x * x * (3 - 2 * x)

export default function Fire({ onDone }: StationProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const sim = useRef(new FireSim())
  const [phase, setPhase] = useState<'ready' | 'blow' | 'done'>('ready')
  const [secs, setSecs] = useState(0)
  const [gusts, setGusts] = useState<number[]>([])
  const st = useRef({ t: 0, nextGust: 1, phase: 'ready' as typeof phase, crackleAcc: 0, lastSec: -1 })
  st.current.phase = phase

  useEffect(() => () => music.stop(), [])

  useCanvasLoop(ref, (g, w, h, dt) => {
    const s = st.current
    const fire = sim.current
    if (s.phase === 'blow') {
      s.t += dt
      if (s.t >= s.nextGust && s.t < BLOW_SECONDS - 1) {
        s.nextGust += GUST_EVERY
        fire.gust()
        sfx.whoosh(0.8)
        setGusts((gs) => [...gs.slice(-3), Date.now()])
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

    // scéna
    const scale = Math.min(w, h) / 760
    const cx = w / 2
    const cy = h * 0.8
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#0d0820')
    sky.addColorStop(0.65, `rgb(${30 + 50 * I},${16 + 14 * I},${45})`)
    sky.addColorStop(1, '#120a16')
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    // zem
    g.fillStyle = `rgb(${28 + 40 * I},${20 + 18 * I},${22})`
    g.beginPath()
    g.ellipse(cx, h * 1.05, w * 0.85, h * 0.32, 0, 0, Math.PI * 2)
    g.fill()
    // stromy po stranách
    g.fillStyle = '#07040d'
    for (const [x, sz] of [
      [0.06, 1.2],
      [0.16, 0.8],
      [0.86, 1.1],
      [0.95, 0.9],
    ])
      tree(g, w * x, h * 0.86, Math.min(w, h) * 0.35 * sz)

    drawFirePit(g, cx, cy, scale, I)
    fire.draw(g, cx, cy, scale)
  })

  const start = () => {
    st.current.t = 0
    st.current.nextGust = 0.6
    music.play(fireDrums, 'ohen')
    music.setTempo(0.85)
    setPhase('blow')
  }

  const pct = Math.min(100, (secs / BLOW_SECONDS) * 100)

  return (
    <div className="layer">
      <canvas ref={ref} className="layer" style={{ width: '100%', height: '100%' }} />

      {gusts.map((id) => (
        <div key={id}>
          <span className="wind left emoji">💨</span>
          <span className="wind right emoji">💨</span>
        </div>
      ))}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title">Rozfoukáme oheň!</h1>
            <p className="subtitle">Až řeknu teď, všichni foukejte!</p>
          </>
        )}
        {phase === 'blow' && (
          <h1 className="title blow-text">
            Foukejte! <span className="emoji">💨</span>
          </h1>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title done-badge">
              Oheň hoří! <span className="emoji">🔥</span>
            </h1>
            <p className="subtitle">To byl ale silný vítr!</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn" style={{ pointerEvents: 'auto', marginTop: '10vmin' }} onClick={start}>
            Foukat! <span className="emoji">💨</span>
          </button>
        </div>
      )}
      {phase === 'blow' && (
        <div className="progress">
          <i style={{ width: `${pct}%` }} />
          <b className="emoji" style={{ left: `${pct}%` }}>
            🔥
          </b>
        </div>
      )}
      {phase === 'done' && (
        <button className="big-btn next-btn" onClick={onDone}>
          Dál ▶
        </button>
      )}
    </div>
  )
}

function tree(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath()
  g.moveTo(x, y - s)
  for (let i = 0; i < 4; i++) {
    const yy = y - s + (s * (i + 1)) / 4
    const ww = (s * 0.18 * (i + 1.5)) / 1.5
    g.lineTo(x + ww, yy)
    g.lineTo(x + ww * 0.45, yy)
  }
  g.lineTo(x + s * 0.05, y)
  g.lineTo(x - s * 0.05, y)
  for (let i = 3; i >= 0; i--) {
    const yy = y - s + (s * (i + 1)) / 4
    const ww = (s * 0.18 * (i + 1.5)) / 1.5
    g.lineTo(x - ww * 0.45, yy)
    g.lineTo(x - ww, yy)
  }
  g.closePath()
  g.fill()
}
