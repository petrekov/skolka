// Částicový oheň pro canvas. Souřadnice jsou lokální (0,0 = střed základny ohně),
// při vykreslení se přeškálují.

type Part = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number }

function sprite(stops: [number, string][]) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [o, col] of stops) gr.addColorStop(o, col)
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 128)
  return c
}

let SPR: HTMLCanvasElement[] | null = null
function sprites() {
  if (!SPR)
    SPR = [
      sprite([[0, 'rgba(255,255,220,1)'], [0.3, 'rgba(255,230,120,0.8)'], [1, 'rgba(255,170,40,0)']]),
      sprite([[0, 'rgba(255,210,90,0.9)'], [0.4, 'rgba(255,130,20,0.6)'], [1, 'rgba(255,80,0,0)']]),
      sprite([[0, 'rgba(255,110,30,0.7)'], [0.5, 'rgba(220,40,10,0.4)'], [1, 'rgba(150,10,0,0)']]),
      sprite([[0, 'rgba(120,110,115,0.5)'], [1, 'rgba(90,80,85,0)']]),
    ]
  return SPR
}

export class FireSim {
  intensity = 0.05
  /** 0.5–1: na slabém zařízení méně (zato větších) plamenů */
  density = 1
  private flames: Part[] = []
  private embers: Part[] = []
  private smoke: Part[] = []
  private acc = [0, 0, 0]
  private time = 0
  private boost = 0
  private wind = 0

  gust() {
    this.boost = 0.25
    this.wind = (Math.random() - 0.5) * 120
  }

  update(dt: number) {
    this.time += dt
    this.boost *= Math.pow(0.4, dt)
    this.wind *= Math.pow(0.3, dt)
    const I = Math.min(1.15, this.intensity + this.boost)
    const rnd = (a: number, b: number) => a + Math.random() * (b - a)
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5

    // nové plameny
    const d = this.density
    const grow = Math.pow(d, -0.25)
    this.acc[0] += dt * (22 + 340 * I) * d
    while (this.acc[0] > 1) {
      this.acc[0]--
      if (I < 0.03) break
      const spread = 20 + 120 * I
      this.flames.push({
        x: gauss() * spread,
        y: rnd(-5, 5),
        vx: rnd(-15, 15),
        vy: -(50 + 270 * I) * rnd(0.6, 1.2),
        life: 0,
        max: (0.45 + 0.6 * I) * rnd(0.7, 1.3),
        size: (16 + 62 * I) * grow * rnd(0.7, 1.3),
      })
    }
    // jiskry
    this.acc[1] += dt * (1 + 28 * I) * d
    while (this.acc[1] > 1) {
      this.acc[1]--
      this.embers.push({ x: gauss() * 60 * (0.3 + I), y: -10, vx: rnd(-40, 40), vy: -rnd(120, 380) * (0.4 + I), life: 0, max: rnd(1.2, 2.8), size: rnd(1.5, 4) })
    }
    // kouř – hlavně když oheň teprve doutná
    this.acc[2] += dt * (I < 0.4 ? 9 : 2.5)
    while (this.acc[2] > 1) {
      this.acc[2]--
      this.smoke.push({ x: gauss() * 30, y: -20 - 240 * I, vx: rnd(-10, 10), vy: -rnd(30, 70), life: 0, max: rnd(2.5, 4.5), size: rnd(30, 60) })
    }

    for (const p of this.flames) {
      p.life += dt
      p.vx += (-p.x * 2.4 + Math.sin(this.time * 7 + p.y * 0.03) * 90 + this.wind) * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    for (const p of this.embers) {
      p.life += dt
      p.vx += (Math.sin(this.time * 3 + p.life * 5) * 60 + this.wind) * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy *= 1 - 0.3 * dt
    }
    for (const p of this.smoke) {
      p.life += dt
      p.x += (p.vx + Math.sin(this.time + p.life) * 15) * dt
      p.y += p.vy * dt
      p.size += 25 * dt
    }
    this.flames = this.flames.filter((p) => p.life < p.max)
    this.embers = this.embers.filter((p) => p.life < p.max)
    this.smoke = this.smoke.filter((p) => p.life < p.max)
  }

  /** Vykreslí oheň s druhou vrstvou světla kolem. */
  draw(g: CanvasRenderingContext2D, cx: number, cy: number, scale: number, glow = true) {
    const [yel, ora, red, smk] = sprites()
    const I = Math.min(1.15, this.intensity + this.boost)
    g.save()
    g.translate(cx, cy)
    g.scale(scale, scale)

    for (const p of this.smoke) {
      const f = p.life / p.max
      g.globalAlpha = Math.sin(f * Math.PI) * 0.35
      g.drawImage(smk, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2)
    }

    g.globalCompositeOperation = 'lighter'
    if (glow) {
      const r = 160 + 520 * I
      const gr = g.createRadialGradient(0, -60 * I, 0, 0, -60 * I, r)
      gr.addColorStop(0, `rgba(255,150,50,${0.12 + 0.3 * I})`)
      gr.addColorStop(1, 'rgba(255,80,20,0)')
      g.globalAlpha = 1
      g.fillStyle = gr
      g.fillRect(-r, -r - 60 * I, r * 2, r * 2)
    }
    // žhavé uhlíky dole
    const coal = g.createRadialGradient(0, 0, 0, 0, 0, 110)
    coal.addColorStop(0, `rgba(255,120,30,${0.25 + 0.5 * I + Math.sin(this.time * 9) * 0.05})`)
    coal.addColorStop(1, 'rgba(255,60,0,0)')
    g.fillStyle = coal
    g.fillRect(-120, -40, 240, 70)

    for (const p of this.flames) {
      const f = p.life / p.max
      const spr = f < 0.22 ? yel : f < 0.55 ? ora : red
      const s = p.size * (1 - f * 0.55)
      g.globalAlpha = Math.min(1, (1 - f) * 1.4) * (0.85 - 0.3 * Math.min(1, I))
      g.drawImage(spr, p.x - s, p.y - s, s * 2, s * 2)
    }
    g.fillStyle = '#ffd27a'
    for (const p of this.embers) {
      const f = p.life / p.max
      g.globalAlpha = 1 - f
      g.beginPath()
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
  }
}

/** Kamenné ohniště s poleny (vykreslit před ohněm). */
export function drawFirePit(g: CanvasRenderingContext2D, cx: number, cy: number, scale: number, heat: number) {
  g.save()
  g.translate(cx, cy)
  g.scale(scale, scale)
  // polena
  const logs: [number, number, number][] = [
    [-20, 8, -0.35],
    [20, 8, 0.35],
    [0, -6, 0],
  ]
  for (const [x, y, a] of logs) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.fillStyle = '#5a3417'
    roundRect(g, -110, -18, 220, 36, 18)
    g.fill()
    g.strokeStyle = `rgba(255,120,30,${0.15 + heat * 0.8})`
    g.lineWidth = 5
    g.stroke()
    g.fillStyle = '#c99a64'
    g.beginPath()
    g.ellipse(110, 0, 12, 18, 0, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#8a5d32'
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(110, 0, 6, 10, 0, 0, Math.PI * 2)
    g.stroke()
    g.restore()
  }
  // kameny
  const n = 13
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const x = Math.cos(a) * 175
    const y = 22 + Math.sin(a) * 42
    if (Math.sin(a) < -0.2) continue // zadní kameny skryje oheň
    g.fillStyle = i % 2 ? '#6d6a75' : '#585561'
    g.beginPath()
    g.ellipse(x, y, 34, 24, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = `rgba(255,150,70,${0.1 + heat * 0.35})`
    g.beginPath()
    g.ellipse(x - Math.cos(a) * 10, y - 8, 22, 10, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
