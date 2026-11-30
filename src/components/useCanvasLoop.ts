import { useEffect, useRef, type RefObject } from 'react'

export type Frame = (g: CanvasRenderingContext2D, w: number, h: number, dt: number, now: number) => void

/** Canvas přes celý rodičovský prvek, s retina rozlišením a smyčkou requestAnimationFrame. */
export function useCanvasLoop(ref: RefObject<HTMLCanvasElement>, frame: Frame) {
  const fn = useRef(frame)
  fn.current = frame
  useEffect(() => {
    const cv = ref.current!
    const g = cv.getContext('2d')!
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      cv.width = Math.round(cv.clientWidth * dpr)
      cv.height = Math.round(cv.clientHeight * dpr)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      fn.current(g, cv.width, cv.height, dt, now / 1000)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [ref])
}
