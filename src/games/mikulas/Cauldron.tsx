import { useEffect, useRef, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { magicWaltz } from '../../audio/songs'
import { useCanvasLoop } from '../../components/useCanvasLoop'
import { drawFirePit, FireSim } from './fireSim'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const ROTATIONS = 30 // kolik otoček je potřeba na hotový lektvar
const AUTO_SPEED = Math.PI * 2 * 0.9 // ot/s při automatickém míchání
const TAU = Math.PI * 2

const COLORS: [number, [number, number, number]][] = [
  [0, [86, 104, 48]],
  [0.3, [60, 190, 75]],
  [0.55, [40, 180, 215]],
  [0.75, [150, 80, 255]],
  [0.9, [255, 80, 215]],
  [1, [255, 210, 74]],
]
function potionColor(p: number) {
  for (let i = 1; i < COLORS.length; i++) {
    if (p <= COLORS[i][0]) {
      const [a, ca] = COLORS[i - 1]
      const [b, cb] = COLORS[i]
      const t = (p - a) / (b - a)
      return ca.map((v, k) => Math.round(v + (cb[k] - v) * t)) as [number, number, number]
    }
  }
  return COLORS[COLORS.length - 1][1]
}
const rgb = (c: number[], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const lighten = (c: number[], k: number) => c.map((v) => v + (255 - v) * k)

const INGREDIENTS = ['🦇', '🐸', '🍄', '🕷️', '🌶️', '⭐', '🦴', '🪶']

type Bubble = { r: number; a: number; age: number; max: number; size: number }
type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number }

export default function Cauldron({ onDone }: StationProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const fire = useRef(new FireSim())
  const [auto, setAuto] = useState(false)
  const [pct, setPct] = useState(0)
  const [done, setDone] = useState(false)
  const s = useRef({
    phase: 0,
    speed: 0,
    progress: 0,
    inputDelta: 0,
    pointers: new Map<number, number>(),
    auto: false,
    done: false,
    bubbles: [] as Bubble[],
    sparks: [] as Spark[],
    steam: [] as { x: number; y: number; life: number; size: number }[],
    bubbleAcc: 0,
    tempoAcc: 0,
    geo: { cx: 0, cy: 0, R: 0 },
    ingredients: INGREDIENTS.map((e, i) => ({ e, r0: 0.35 + (i % 3) * 0.2, a0: (i / INGREDIENTS.length) * TAU, at: 0.08 + i * 0.1, gone: false })),
  })
  s.current.auto = auto

  useEffect(() => {
    music.play(magicWaltz, 'kotlik')
    music.setTempo(0.7)
    return () => music.stop()
  }, [])

  const angleAt = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    const dpr = ref.current!.width / r.width
    const { cx, cy } = s.current.geo
    return Math.atan2(((e.clientY - r.top) * dpr - cy) / 0.6, (e.clientX - r.left) * dpr - cx)
  }
  const onDown = (e: React.PointerEvent) => {
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* syntetické události */
    }
    s.current.pointers.set(e.pointerId, angleAt(e))
  }
  const onMove = (e: React.PointerEvent) => {
    const st = s.current
    const last = st.pointers.get(e.pointerId)
    if (last === undefined) return
    const a = angleAt(e)
    let d = a - last
    if (d > Math.PI) d -= TAU
    if (d < -Math.PI) d += TAU
    st.inputDelta += d
    st.pointers.set(e.pointerId, a)
  }
  const onUp = (e: React.PointerEvent) => s.current.pointers.delete(e.pointerId)

  useCanvasLoop(ref, (g, w, h, dt, now) => {
    const st = s.current
    // ---- fyzika míchání ----
    if (st.pointers.size > 0) {
      const measured = Math.max(-4 * Math.PI, Math.min(4 * Math.PI, st.inputDelta / Math.max(dt, 0.001)))
      st.speed += (measured - st.speed) * Math.min(1, dt * 10)
      st.inputDelta = 0
    } else if (st.auto) {
      const target = st.speed < 0 ? -AUTO_SPEED : AUTO_SPEED
      st.speed += (target - st.speed) * Math.min(1, dt * 1.5)
    } else {
      st.speed *= Math.exp(-0.9 * dt)
    }
    st.phase += st.speed * dt
    const spd = Math.abs(st.speed)
    if (!st.done) {
      st.progress = Math.min(1, st.progress + (spd / TAU / ROTATIONS) * dt)
      if (st.progress >= 1) {
        st.done = true
        setDone(true)
        sfx.tada()
        burst(st, st.geo.cx, st.geo.cy, st.geo.R)
      }
    }
    const P = st.progress
    st.tempoAcc += dt
    if (st.tempoAcc > 0.3) {
      st.tempoAcc = 0
      setPct(P * 100)
      music.setTempo(0.7 + Math.min(1, spd / (TAU * 1.2)) * 0.6)
    }

    // ---- geometrie ----
    const R = Math.min(w * 0.28, h * 0.3)
    const cx = w / 2
    const rimY = h * 0.43
    st.geo = { cx, cy: rimY, R }
    const rx = R * 0.9
    const ry = R * 0.27
    const ly = rimY + R * 0.03
    const col = potionColor(P)

    // pozadí – jeskyně
    const bg = g.createRadialGradient(cx, rimY, R * 0.3, cx, rimY, Math.max(w, h) * 0.8)
    bg.addColorStop(0, rgb(lighten(col, 0.1).map((v) => v * 0.35)))
    bg.addColorStop(1, '#0b0614')
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)

    // oheň pod kotlíkem
    const fireY = rimY + R * 1.3
    fire.current.intensity = 0.45 + 0.25 * Math.min(1, spd / TAU)
    fire.current.update(dt)
    drawFirePit(g, cx, fireY, R / 330, 0.7)
    fire.current.draw(g, cx, fireY, R / 380, false)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1

    // tělo kotlíku
    const body = g.createLinearGradient(cx - R * 1.2, 0, cx + R * 1.2, 0)
    body.addColorStop(0, '#0d0d12')
    body.addColorStop(0.35, '#3a3a48')
    body.addColorStop(0.55, '#262632')
    body.addColorStop(1, '#08080c')
    g.fillStyle = '#121218'
    for (const dx of [-0.6, 0.6]) {
      g.beginPath()
      g.moveTo(cx + dx * R - R * 0.08, rimY + R * 0.9)
      g.lineTo(cx + dx * R * 1.25 - R * 0.06, rimY + R * 1.32)
      g.lineTo(cx + dx * R * 1.25 + R * 0.1, rimY + R * 1.32)
      g.lineTo(cx + dx * R + R * 0.12, rimY + R * 0.9)
      g.fill()
    }
    g.fillStyle = body
    g.beginPath()
    g.moveTo(cx - R, rimY)
    g.bezierCurveTo(cx - R * 1.35, rimY + R * 0.6, cx - R * 0.9, rimY + R * 1.15, cx, rimY + R * 1.15)
    g.bezierCurveTo(cx + R * 0.9, rimY + R * 1.15, cx + R * 1.35, rimY + R * 0.6, cx + R, rimY)
    g.fill()
    // odlesk ohně na kotlíku
    const refl = g.createLinearGradient(0, rimY + R * 1.15, 0, rimY + R * 0.5)
    refl.addColorStop(0, 'rgba(255,120,30,0.45)')
    refl.addColorStop(1, 'rgba(255,120,30,0)')
    g.fillStyle = refl
    g.fill()
    // ucha
    g.strokeStyle = '#1c1c24'
    g.lineWidth = R * 0.07
    for (const sx of [-1, 1]) {
      g.beginPath()
      g.arc(cx + sx * R * 1.08, rimY + R * 0.25, R * 0.14, 0, TAU)
      g.stroke()
    }

    // ---- tekutina ----
    g.save()
    g.beginPath()
    g.ellipse(cx, ly, rx, ry, 0, 0, TAU)
    g.clip()
    const liq = g.createRadialGradient(cx, ly, 0, cx, ly, rx)
    liq.addColorStop(0, rgb(lighten(col, 0.25)))
    liq.addColorStop(1, rgb(col.map((v) => v * 0.55)))
    g.fillStyle = liq
    g.fillRect(cx - rx, ly - ry, rx * 2, ry * 2)
    // vír uprostřed
    const vort = g.createRadialGradient(cx, ly, 0, cx, ly, rx * (0.15 + Math.min(0.35, spd * 0.05)))
    vort.addColorStop(0, `rgba(0,0,0,${Math.min(0.55, spd * 0.07)})`)
    vort.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = vort
    g.fillRect(cx - rx, ly - ry, rx * 2, ry * 2)
    // spirály
    const dir = st.speed >= 0 ? 1 : -1
    const twist = 2.2 + Math.min(5, spd * 0.6)
    g.lineCap = 'round'
    for (let k = 0; k < 5; k++) {
      g.beginPath()
      for (let r = 0.05; r <= 1.0001; r += 0.025) {
        const a = st.phase + (k / 5) * TAU - dir * twist * r
        const x = cx + Math.cos(a) * r * rx
        const y = ly + Math.sin(a) * r * ry
        if (r === 0.05) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.strokeStyle = rgb(lighten(col, 0.55), 0.18 + Math.min(0.4, spd * 0.06))
      g.lineWidth = R * 0.035
      g.stroke()
    }
    // přísady
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const ing of st.ingredients) {
      if (!ing.gone && P >= ing.at) {
        ing.gone = true
        sfx.sparkle()
      }
      const sink = ing.gone ? 0 : 1
      const r = ing.r0 * (1 - P * 0.5)
      const a = ing.a0 + st.phase * (1.15 - r * 0.4)
      const size = R * 0.2 * (0.75 + 0.25 * Math.sin(a)) // vzadu menší
      const x = cx + Math.cos(a) * r * rx
      const y = ly + Math.sin(a) * r * ry - size * 0.25 + Math.sin(now * 3 + ing.a0) * R * 0.01
      if (!sink) continue
      g.font = `${size}px "Noto Color Emoji", "Segoe UI Emoji", sans-serif`
      g.globalAlpha = 1
      g.fillText(ing.e, x, y)
    }
    // bubliny
    st.bubbleAcc += dt * (1.5 + spd * 2 + P * 4)
    while (st.bubbleAcc > 1) {
      st.bubbleAcc--
      st.bubbles.push({ r: Math.sqrt(Math.random()) * 0.9, a: Math.random() * TAU, age: 0, max: 0.6 + Math.random() * 0.8, size: 0.02 + Math.random() * 0.05 })
    }
    for (const b of st.bubbles) {
      b.age += dt
      b.a += st.speed * dt * (1.1 - b.r * 0.4)
      const k = b.age / b.max
      const x = cx + Math.cos(b.a) * b.r * rx
      const y = ly + Math.sin(b.a) * b.r * ry
      g.globalAlpha = 1 - k * 0.5
      g.strokeStyle = rgb(lighten(col, 0.7))
      g.lineWidth = R * 0.008
      g.beginPath()
      g.arc(x, y - b.size * R * k * 0.5, b.size * R * (0.4 + k * 0.6), 0, TAU)
      g.stroke()
    }
    const before = st.bubbles.length
    st.bubbles = st.bubbles.filter((b) => b.age < b.max)
    if (before - st.bubbles.length > 0 && Math.random() < 0.45) sfx.bubble(0.5 + Math.min(0.5, spd * 0.1))
    g.restore()
    g.globalAlpha = 1

    // okraj kotlíku
    g.lineWidth = R * 0.11
    g.strokeStyle = '#2b2b36'
    g.beginPath()
    g.ellipse(cx, rimY, R, R * 0.3, 0, 0, TAU)
    g.stroke()
    g.lineWidth = R * 0.025
    g.strokeStyle = 'rgba(255,255,255,0.18)'
    g.beginPath()
    g.ellipse(cx, rimY - R * 0.03, R, R * 0.3, 0, Math.PI * 1.1, Math.PI * 1.9)
    g.stroke()

    // vařečka
    const sa = st.phase
    const px = cx + Math.cos(sa) * 0.55 * rx
    const py = ly + Math.sin(sa) * 0.55 * ry
    const tx = px + Math.cos(sa) * R * 0.25
    const ty = py - R * 1.05
    g.strokeStyle = '#8a5a2b'
    g.lineWidth = R * 0.07
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(px, py)
    g.lineTo(tx, ty)
    g.stroke()
    g.strokeStyle = '#b07a42'
    g.lineWidth = R * 0.025
    g.beginPath()
    g.moveTo(px + R * 0.01, py - R * 0.05)
    g.lineTo(tx + R * 0.01, ty + R * 0.05)
    g.stroke()
    g.strokeStyle = rgb(lighten(col, 0.6), 0.7)
    g.lineWidth = R * 0.012
    g.beginPath()
    g.ellipse(px, py, R * 0.08, R * 0.025, 0, 0, TAU)
    g.stroke()

    // pára
    if (Math.random() < dt * (3 + spd + P * 6)) st.steam.push({ x: cx + (Math.random() - 0.5) * rx * 1.4, y: ly, life: 0, size: R * (0.1 + Math.random() * 0.12) })
    for (const p of st.steam) {
      p.life += dt
      p.y -= R * 0.25 * dt
      p.x += Math.sin(p.life * 2 + p.size) * R * 0.05 * dt
      p.size += R * 0.06 * dt
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size)
      const sc = lighten(col, 0.75)
      gr.addColorStop(0, rgb(sc, 0.22 * Math.max(0, 1 - p.life / 3)))
      gr.addColorStop(1, rgb(sc, 0))
      g.fillStyle = gr
      g.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2)
    }
    st.steam = st.steam.filter((p) => p.life < 3)

    // kouzelné jiskry
    if (st.done && Math.random() < dt * 6) burst(st, cx, ly, R, 3)
    g.globalCompositeOperation = 'lighter'
    for (const p of st.sparks) {
      p.life += dt
      p.vy += R * 0.8 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const a = Math.max(0, 1 - p.life / 1.6)
      g.fillStyle = `hsla(${p.hue},100%,70%,${a})`
      star(g, p.x, p.y, R * 0.035 * (0.5 + a))
    }
    st.sparks = st.sparks.filter((p) => p.life < 1.6)
    g.globalCompositeOperation = 'source-over'
  })

  return (
    <div className="layer">
      <canvas
        ref={ref}
        className="layer"
        style={{ width: '100%', height: '100%', touchAction: 'none' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {done ? (
          <>
            <h1 className="title done-badge">
              Lektvar je hotový! <span className="emoji">✨</span>
            </h1>
            <p className="subtitle">Čertovsky dobrá práce!</p>
          </>
        ) : (
          <>
            <h1 className="title">Mícháme kouzelný lektvar!</h1>
            <p className="subtitle">
              Kružte rukama dokola <span className="emoji">🥄</span>
            </p>
          </>
        )}
      </div>
      {!done && (
        <div className="progress">
          <i style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#4fbf4a,#9b4dff,#ff4fd8,#ffd24a)' }} />
          <b className="emoji" style={{ left: `${pct}%` }}>
            🧪
          </b>
        </div>
      )}
      <button
        className="tb-btn"
        style={{ position: 'absolute', left: 16, bottom: 16, width: 'auto', borderRadius: 999, padding: '0 18px', fontFamily: 'var(--font)', fontSize: 20, fontWeight: 700, background: auto ? 'rgba(255,204,77,0.5)' : undefined }}
        onClick={() => setAuto((a) => !a)}
        title="Kotlík se míchá sám (děti míchají ve vzduchu)"
      >
        {auto ? '⏸ zastavit' : '🥄 míchat samo'}
      </button>
      {done && (
        <button className="big-btn next-btn" onClick={onDone}>
          Dál ▶
        </button>
      )}
    </div>
  )
}

function burst(st: { sparks: Spark[] }, x: number, y: number, R: number, n = 60) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU
    const v = R * (0.5 + Math.random() * 1.8)
    st.sparks.push({ x, y, vx: Math.cos(a) * v * 0.8, vy: -Math.abs(Math.sin(a)) * v - R * 0.4, life: 0, hue: Math.random() * 360 })
  }
}

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? r * 0.4 : r
    const a = (i / 8) * TAU - Math.PI / 2
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  g.closePath()
  g.fill()
}
