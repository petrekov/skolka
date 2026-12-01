import { useEffect, useRef, type RefObject } from 'react'

/** quality: 1 = plná kvalita, nižší = slabé zařízení (méně částic). */
export type Frame = (g: CanvasRenderingContext2D, w: number, h: number, dt: number, now: number, quality: number) => void

type Opts = {
  /** Strop počtu pixelů plátna – rozmazané efekty (oheň) stačí kreslit v nižším rozlišení. */
  maxPixels?: number
}

const MIN_QUALITY = 0.5
// pod touto plynulostí se ubírá kvalita (30 fps je ještě v pohodě)
const MIN_FPS = 25

/**
 * Canvas přes celý rodičovský prvek se smyčkou requestAnimationFrame.
 * Když zařízení nestíhá (interaktivní tabule bývají slabé), samo sníží rozlišení
 * plátna a hodnotu `quality`, aby animace neškubala.
 */
export function useCanvasLoop(ref: RefObject<HTMLCanvasElement>, frame: Frame, opts: Opts = {}) {
  const fn = useRef(frame)
  fn.current = frame
  const maxPixels = opts.maxPixels ?? Infinity
  useEffect(() => {
    const cv = ref.current!
    const g = cv.getContext('2d')!
    let quality = 1
    const resize = () => {
      const cw = cv.clientWidth
      const ch = cv.clientHeight
      let k = Math.min(2, devicePixelRatio || 1)
      if (cw * ch * k * k > maxPixels) k = Math.sqrt(maxPixels / (cw * ch))
      k *= quality
      cv.width = Math.max(1, Math.round(cw * k))
      cv.height = Math.max(1, Math.round(ch * k))
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    let raf = 0
    let last = performance.now()
    // měření plynulosti: průměrná délka snímku za poslední ~1 s
    let winTime = 0
    let winFrames = 0
    let warmup = 0.6
    const loop = (now: number) => {
      const real = (now - last) / 1000
      last = now
      const dt = Math.min(0.05, real)
      fn.current(g, cv.width, cv.height, dt, now / 1000, quality)
      if (warmup > 0) warmup -= real
      else if (real < 0.5) {
        // dlouhé pauzy (skrytá záložka) nepočítat
        winTime += real
        winFrames++
        if (winTime >= 1) {
          const fps = winFrames / winTime
          if (fps < MIN_FPS && quality > MIN_QUALITY) {
            quality = Math.max(MIN_QUALITY, quality - 0.15)
            resize()
          }
          winTime = 0
          winFrames = 0
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [ref, maxPixels])
}
