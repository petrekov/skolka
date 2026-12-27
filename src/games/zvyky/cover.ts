import { useEffect, useState } from 'react'

/**
 * Přepočet bodu v obrázku pozadí (0..1) na obrazovku pro `background-size: cover`
 * (obrázek je vycentrovaný a ořízne se to, co přesahuje).
 */
export function useCover(bgW: number, bgH: number) {
  const [vw, setVw] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const on = () => setVw({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const k = Math.max(vw.w / bgW, vw.h / bgH)
  const iw = bgW * k
  const ih = bgH * k
  return {
    vw: vw.w,
    vh: vw.h,
    /** měřítko: 1 px obrázku = k px obrazovky */
    k,
    map: (x: number, y: number) => [(vw.w - iw) / 2 + x * iw, (vw.h - ih) / 2 + y * ih] as const,
  }
}

/** Zamíchá kopii pole. */
export function shuffle<T>(a: T[]): T[] {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

/** Načte a rozbalí obrázky dopředu, ať se v animaci neobjeví pozdě. */
export function preload(urls: string[]) {
  for (const u of urls) {
    const img = new Image()
    img.src = u
    img.decode?.().catch(() => {})
  }
}

/** Totéž, ale jeden po druhém: velká pozadí by jinak slabou tabuli při startu na chvíli zahltila. */
export async function preloadSlowly(urls: string[]) {
  for (const u of urls) {
    const img = new Image()
    img.src = u
    await img.decode?.().catch(() => {})
  }
}
