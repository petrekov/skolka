import { useEffect, useRef } from 'react'
import { useLite } from '../perf'

/** Sníh se kreslí nanejvýš v tomhle rozlišení (prohlížeč ho roztáhne) – na 4K tabuli by jinak brzdil. */
const MAX_PIXELS = 1_000_000
const LITE_PIXELS = 350_000

/** Jemně padající sníh přes celou obrazovku (nebo s `rise` stoupající jiskry). */
export default function Snow({ count = 140, opacity = 0.85, color = '#fff', rise = false }: { count?: number; opacity?: number; color?: string; rise?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const lite = useLite()
  useEffect(() => {
    const n = lite ? Math.round(count * 0.4) : count
    const cv = ref.current!
    const g = cv.getContext('2d')!
    let w = 0
    let h = 0
    let k = 1
    const resize = () => {
      const cw = cv.clientWidth
      const ch = cv.clientHeight
      k = Math.min(devicePixelRatio || 1, Math.sqrt((lite ? LITE_PIXELS : MAX_PIXELS) / Math.max(1, cw * ch)))
      w = cv.width = Math.max(1, Math.round(cw * k))
      h = cv.height = Math.max(1, Math.round(ch * k))
    }
    resize()
    window.addEventListener('resize', resize)
    const flakes = Array.from({ length: n }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 3.5,
      s: 0.02 + Math.random() * 0.05,
      p: Math.random() * 6,
    }))
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      g.clearRect(0, 0, w, h)
      g.fillStyle = color
      for (const f of flakes) {
        f.y += f.s * dt * (0.6 + f.r / 4) * (rise ? -1.6 : 1)
        f.p += dt
        if (f.y > 1.02 || f.y < -0.02) {
          f.y = rise ? 1.02 : -0.02
          f.x = Math.random()
        }
        const x = (f.x + Math.sin(f.p) * 0.01) * w
        g.globalAlpha = 0.35 + f.r / 7
        g.beginPath()
        g.arc(x, f.y * h, f.r * k, 0, Math.PI * 2)
        g.fill()
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [count, color, rise, lite])
  return <canvas ref={ref} className="layer" style={{ width: '100%', height: '100%', opacity, pointerEvents: 'none' }} />
}
