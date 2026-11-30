import { useEffect, useRef, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { magicWaltz } from '../../audio/songs'
import { useCanvasLoop } from '../../components/useCanvasLoop'
import { FireSim } from './fireSim'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const ROTATIONS = 30 // kolik otoček je potřeba na hotový lektvar
const AUTO_SPEED = Math.PI * 2 * 0.9 // ot/s při automatickém míchání
const TAU = Math.PI * 2

// Kotlík z ChatGPT (assets-src/kotel.png): otvor byl vybarvený #00FF00 a skript
// scripts/chroma-hole.mjs z něj udělal průhlednou díru – tady jsou její rozměry.
const KOTEL = { src: '/img/ui/kotel.webp', aspect: 1.1699, hole: { cx: 0.4992, cy: 0.1631, rx: 0.3346, ry: 0.0972 }, fire: { x: 0.5, y: 0.82 } }

const COLORS: [number, [number, number, number]][] = [
  [0, [70, 120, 40]],
  [0.3, [60, 210, 90]],
  [0.55, [40, 190, 235]],
  [0.75, [160, 80, 255]],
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
const rgb = (c: number[], a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const lighten = (c: number[], k: number) => c.map((v) => v + (255 - v) * k)

// přísady (public/img/lektvar/*.webp) – postupně se rozpouštějí
const INGREDIENTS = ['netopyr', 'zaba', 'houba', 'pavouk', 'paprika', 'hvezda', 'kost', 'pero']

type Bubble = { r: number; a: number; age: number; max: number; size: number }
type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number }

function loadImg(src: string) {
  const i = new Image()
  i.src = src
  return i
}

export default function Cauldron({ onDone }: StationProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const fire = useRef(new FireSim())
  const imgs = useRef({
    bg: loadImg('/img/ui/dilna.webp'),
    kotel: loadImg(KOTEL.src),
    ing: INGREDIENTS.map((n) => loadImg(`/img/lektvar/${n}.webp`)),
  })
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
    geo: { cx: 0, cy: 0, rx: 1, ry: 1 },
    ingredients: INGREDIENTS.map((_, i) => ({ r0: 0.3 + (i % 3) * 0.22, a0: (i / INGREDIENTS.length) * TAU, at: 0.08 + i * 0.1, gone: 0 })),
  })
  s.current.auto = auto

  useEffect(() => {
    music.play(magicWaltz, { key: 'kotlik' })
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
    const im = imgs.current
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
        burst(st, st.geo.cx, st.geo.cy, st.geo.rx, 80)
      }
    }
    const P = st.progress
    st.tempoAcc += dt
    if (st.tempoAcc > 0.3) {
      st.tempoAcc = 0
      setPct(P * 100)
      music.setTempo(0.7 + Math.min(1, spd / (TAU * 1.2)) * 0.6)
    }

    // ---- pozadí (cover) ----
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.fillStyle = '#0b0614'
    g.fillRect(0, 0, w, h)
    if (im.bg.complete && im.bg.naturalWidth) {
      const k = Math.max(w / im.bg.naturalWidth, h / im.bg.naturalHeight)
      g.drawImage(im.bg, (w - im.bg.naturalWidth * k) / 2, (h - im.bg.naturalHeight * k) / 2, im.bg.naturalWidth * k, im.bg.naturalHeight * k)
    }
    g.fillStyle = 'rgba(8,3,14,0.35)'
    g.fillRect(0, 0, w, h)

    // ---- geometrie kotlíku ----
    const aspect = im.kotel.naturalWidth ? im.kotel.naturalWidth / im.kotel.naturalHeight : KOTEL.aspect
    let ch = h * 0.58
    let cw = ch * aspect
    if (cw > w * 0.75) {
      cw = w * 0.75
      ch = cw / aspect
    }
    const left = (w - cw) / 2
    const top = h * 0.84 - ch
    const H0 = KOTEL.hole
    const cx = left + H0.cx * cw
    const ly = top + H0.cy * ch
    const rx = H0.rx * cw * 1.04
    const ry = H0.ry * ch * 1.08
    st.geo = { cx, cy: ly, rx, ry }
    const col = potionColor(P)
    const R = rx // měřítko efektů


    // ---- tekutina (pod kotlíkem, prosvítá otvorem) ----
    g.save()
    g.beginPath()
    g.ellipse(cx, ly, rx, ry, 0, 0, TAU)
    g.clip()
    const liq = g.createRadialGradient(cx, ly - ry * 0.2, 0, cx, ly, rx)
    liq.addColorStop(0, rgb(lighten(col, 0.45)))
    liq.addColorStop(0.6, rgb(col))
    liq.addColorStop(1, rgb(col.map((v) => v * 0.35)))
    g.fillStyle = liq
    g.fillRect(cx - rx, ly - ry, rx * 2, ry * 2)
    // vír uprostřed
    const vr = rx * (0.18 + Math.min(0.35, spd * 0.05))
    const vort = g.createRadialGradient(cx, ly, 0, cx, ly, vr)
    vort.addColorStop(0, `rgba(0,0,0,${Math.min(0.6, 0.1 + spd * 0.07)})`)
    vort.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = vort
    g.fillRect(cx - rx, ly - ry, rx * 2, ry * 2)
    // spirálová ramena – světlé pruhy, které se točí s mícháním
    const dir = st.speed >= 0 ? 1 : -1
    const twist = 2.4 + Math.min(5, spd * 0.7)
    g.lineCap = 'round'
    g.globalCompositeOperation = 'lighter'
    for (let k = 0; k < 6; k++) {
      g.beginPath()
      for (let r = 0.04; r <= 1.0001; r += 0.02) {
        const a = st.phase + (k / 6) * TAU - dir * twist * r
        const x = cx + Math.cos(a) * r * rx
        const y = ly + Math.sin(a) * r * ry
        if (r < 0.05) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.strokeStyle = rgb(lighten(col, 0.6), 0.12 + Math.min(0.35, spd * 0.05) + P * 0.1)
      g.lineWidth = R * (0.05 + 0.02 * Math.sin(now * 2 + k))
      g.stroke()
    }
    g.globalCompositeOperation = 'source-over'
    // přísady – plavou ve víru, postupně se rozpustí
    for (let i = 0; i < st.ingredients.length; i++) {
      const ing = st.ingredients[i]
      const img = im.ing[i]
      if (P >= ing.at && ing.gone === 0) {
        ing.gone = 0.0001
        sfx.sparkle()
        burst(st, cx, ly, rx, 10)
      }
      if (ing.gone > 0) ing.gone = Math.min(1, ing.gone + dt * 1.5)
      if (ing.gone >= 1 || !img.complete || !img.naturalWidth) continue
      const r = ing.r0 * (1 - P * 0.4)
      const a = ing.a0 + st.phase * (1.15 - r * 0.4)
      const depth = 0.75 + 0.25 * Math.sin(a) // vzadu menší
      const size = rx * 0.32 * depth * (1 - ing.gone)
      const x = cx + Math.cos(a) * r * rx
      const y = ly + Math.sin(a) * r * ry + Math.sin(now * 3 + ing.a0) * ry * 0.04
      g.save()
      g.globalAlpha = 1 - ing.gone
      g.translate(x, y)
      g.rotate(Math.sin(now * 1.5 + i) * 0.3 + (ing.gone * 3))
      const k = size / Math.max(img.naturalWidth, img.naturalHeight)
      g.drawImage(img, (-img.naturalWidth * k) / 2, (-img.naturalHeight * k) / 2 - size * 0.15, img.naturalWidth * k, img.naturalHeight * k)
      g.restore()
    }
    // bubliny
    st.bubbleAcc += dt * (2 + spd * 2.5 + P * 5)
    while (st.bubbleAcc > 1) {
      st.bubbleAcc--
      st.bubbles.push({ r: Math.sqrt(Math.random()) * 0.9, a: Math.random() * TAU, age: 0, max: 0.5 + Math.random() * 0.8, size: 0.02 + Math.random() * 0.05 })
    }
    for (const b of st.bubbles) {
      b.age += dt
      b.a += st.speed * dt * (1.1 - b.r * 0.4)
      const k = b.age / b.max
      const x = cx + Math.cos(b.a) * b.r * rx
      const y = ly + Math.sin(b.a) * b.r * ry
      const br = b.size * R * (0.4 + k * 0.6)
      const bg = g.createRadialGradient(x - br * 0.3, y - br * 0.4, br * 0.1, x, y, br)
      bg.addColorStop(0, rgb(lighten(col, 0.9), 0.9))
      bg.addColorStop(0.7, rgb(lighten(col, 0.3), 0.5))
      bg.addColorStop(1, rgb(lighten(col, 0.8), 0.8))
      g.globalAlpha = 1 - k * 0.4
      g.fillStyle = bg
      g.beginPath()
      g.arc(x, y - br * 0.3, br, 0, TAU)
      g.fill()
    }
    g.globalAlpha = 1
    const before = st.bubbles.length
    st.bubbles = st.bubbles.filter((b) => b.age < b.max)
    if (before - st.bubbles.length > 0 && Math.random() < 0.4) sfx.bubble(0.5 + Math.min(0.5, spd * 0.1))
    // lesk na hladině
    g.globalCompositeOperation = 'lighter'
    const gl = g.createRadialGradient(cx, ly, 0, cx, ly, rx)
    gl.addColorStop(0, rgb(lighten(col, 0.5), 0.25 + P * 0.25))
    gl.addColorStop(1, rgb(col, 0))
    g.fillStyle = gl
    g.fillRect(cx - rx, ly - ry, rx * 2, ry * 2)
    g.restore()

    // vařečka (dolní část schová přední okraj kotlíku)
    const sa = st.phase
    const px = cx + Math.cos(sa) * 0.5 * rx
    const py = ly + Math.sin(sa) * 0.5 * ry
    const tx = px + Math.cos(sa) * rx * 0.25
    const ty = py - rx * 1.1
    const wood = g.createLinearGradient(px - rx * 0.05, 0, px + rx * 0.05, 0)
    wood.addColorStop(0, '#5a3414')
    wood.addColorStop(0.5, '#b8803f')
    wood.addColorStop(1, '#5a3414')
    g.globalCompositeOperation = 'source-over'
    g.strokeStyle = '#2a1606'
    g.lineWidth = R * 0.1
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(px, py)
    g.lineTo(tx, ty)
    g.stroke()
    g.strokeStyle = '#a06a32'
    g.lineWidth = R * 0.07
    g.beginPath()
    g.moveTo(px, py)
    g.lineTo(tx, ty)
    g.stroke()
    g.strokeStyle = 'rgba(255,220,160,0.35)'
    g.lineWidth = R * 0.02
    g.beginPath()
    g.moveTo(px - R * 0.015, py - R * 0.05)
    g.lineTo(tx - R * 0.015, ty + R * 0.05)
    g.stroke()
    g.strokeStyle = rgb(lighten(col, 0.7), 0.8)
    g.lineWidth = R * 0.015
    g.beginPath()
    g.ellipse(px, py, R * 0.1, R * 0.03, 0, 0, TAU)
    g.stroke()

    // kotlík
    if (im.kotel.complete && im.kotel.naturalWidth) g.drawImage(im.kotel, left, top, cw, ch)

    // oheň mezi nohama kotlíku – plameny olizují dno
    fire.current.intensity = 0.32 + 0.25 * Math.min(1, spd / TAU)
    fire.current.update(dt)
    fire.current.draw(g, left + KOTEL.fire.x * cw, top + KOTEL.fire.y * ch, cw / 1050, true)
    g.globalAlpha = 1

    // záře lektvaru nad kotlíkem
    g.globalCompositeOperation = 'lighter'
    const aura = g.createRadialGradient(cx, ly, rx * 0.3, cx, ly - ry, rx * (1.4 + P))
    aura.addColorStop(0, rgb(col, 0.18 + P * 0.25 + (st.done ? 0.15 : 0)))
    aura.addColorStop(1, rgb(col, 0))
    g.fillStyle = aura
    g.fillRect(cx - rx * 3, ly - rx * 3, rx * 6, rx * 4)

    // pára
    g.globalCompositeOperation = 'source-over'
    if (Math.random() < dt * (3 + spd + P * 6)) st.steam.push({ x: cx + (Math.random() - 0.5) * rx * 1.4, y: ly, life: 0, size: R * (0.12 + Math.random() * 0.14) })
    for (const p of st.steam) {
      p.life += dt
      p.y -= R * 0.28 * dt
      p.x += Math.sin(p.life * 2 + p.size) * R * 0.05 * dt
      p.size += R * 0.07 * dt
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size)
      const sc = lighten(col, 0.75)
      gr.addColorStop(0, rgb(sc, 0.22 * Math.max(0, 1 - p.life / 3)))
      gr.addColorStop(1, rgb(sc, 0))
      g.fillStyle = gr
      g.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2)
    }
    st.steam = st.steam.filter((p) => p.life < 3)

    // kouzelné jiskry
    if (st.done && Math.random() < dt * 8) burst(st, cx, ly, rx, 3)
    g.globalCompositeOperation = 'lighter'
    for (const p of st.sparks) {
      p.life += dt
      p.vy += R * 0.8 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const a = Math.max(0, 1 - p.life / 1.6)
      g.fillStyle = `hsla(${p.hue},100%,70%,${a})`
      star(g, p.x, p.y, R * 0.04 * (0.5 + a))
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
            <h1 className="title done-badge">Lektvar je hotový!</h1>
            <p className="subtitle">Čertovsky dobrá práce!</p>
          </>
        ) : (
          <>
            <h1 className="title">Mícháme kouzelný lektvar!</h1>
            <p className="subtitle">Kružte rukama dokola</p>
          </>
        )}
      </div>
      {!done && (
        <div className="progress">
          <i style={{ clipPath: `inset(0 ${100 - pct * 0.86 - 7}% 0 0)` }} />
          <b style={{ left: `${7 + pct * 0.86}%` }}>
            <img src="/img/ui/star.webp" alt="" />
          </b>
        </div>
      )}
      <button className={'pill-btn' + (auto ? ' on' : '')} onClick={() => setAuto((a) => !a)} title="Kotlík se míchá sám (děti míchají ve vzduchu)">
        {auto ? 'Zastavit' : 'Míchat samo'}
      </button>
      {done && (
        <button className="big-btn next-btn" onClick={onDone}>
          Dál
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
