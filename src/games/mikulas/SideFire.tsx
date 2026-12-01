import { useEffect, useRef } from 'react'
import { useCanvasLoop } from '../../components/useCanvasLoop'
import { FireSim } from './fireSim'

/** Ohnivý sloup po straně jeviště, který do rytmu vyšlehne. */
export default function SideFire({ side, beat }: { side: 'left' | 'right'; beat: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const sim = useRef(new FireSim())
  useEffect(() => {
    if (beat >= 0 && beat % 2 === 0) sim.current.gust()
  }, [beat])
  useCanvasLoop(
    ref,
    (g, w, h, dt, _now, quality) => {
      const f = sim.current
      f.density = quality
      f.intensity = beat >= 0 ? 0.55 : 0.3
      f.update(dt)
      g.globalCompositeOperation = 'source-over'
      g.clearRect(0, 0, w, h)
      f.draw(g, w / 2, h * 0.97, w / 420, true)
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
    },
    { maxPixels: 200_000 },
  )
  return (
    <canvas
      ref={ref}
      style={{ position: 'absolute', bottom: 0, [side]: '2vw', width: '26vmin', height: '70vh', pointerEvents: 'none', zIndex: 1 }}
    />
  )
}
