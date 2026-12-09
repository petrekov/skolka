import { useEffect, useState } from 'react'

// Úsporný režim pro slabé tabule: vypne nekonečné ozdobné animace, rozmazané stíny a zredukuje sníh.
// Zapne se sám, když hra běží pod ~35 snímků za sekundu (a zapamatuje si to pro příště).
// Ručně: adresa s ?lite=1 (zapnout natrvalo), ?lite=0 (vypnout a už nezapínat samo), ?lite=auto (zase samo).

const KEY = 'skolka-lite'
const MIN_FPS = 35

type Mode = 'auto' | 'on' | 'off'

function readMode(): Mode {
  const q = new URLSearchParams(location.search).get('lite')
  if (q === '1') localStorage.setItem(KEY, 'on')
  if (q === '0') localStorage.setItem(KEY, 'off')
  if (q === 'auto') {
    localStorage.removeItem(KEY)
    localStorage.removeItem(KEY + '-auto')
  }
  const v = localStorage.getItem(KEY)
  return v === 'on' || v === 'off' ? v : 'auto'
}

const mode = readMode()
let lite = mode === 'on' || (mode === 'auto' && localStorage.getItem(KEY + '-auto') === '1')
const listeners = new Set<(v: boolean) => void>()

function apply() {
  document.documentElement.classList.toggle('lite', lite)
  listeners.forEach((l) => l(lite))
}

export function isLite() {
  return lite
}

export function useLite() {
  const [v, setV] = useState(lite)
  useEffect(() => {
    listeners.add(setV)
    setV(lite)
    return () => {
      listeners.delete(setV)
    }
  }, [])
  return v
}

/** Hlídá plynulost: dvě po sobě jdoucí pomalé sekundy → úsporný režim. */
function watch() {
  let last = performance.now()
  let t = 0
  let frames = 0
  let slow = 0
  let warmup = 1.5
  const loop = (now: number) => {
    const dt = (now - last) / 1000
    last = now
    if (lite) return
    if (document.hidden || dt > 0.5) {
      // skrytá karta / uspání – nepočítat
      t = frames = 0
    } else if (warmup > 0) {
      warmup -= dt
    } else {
      t += dt
      frames++
      if (t >= 1) {
        slow = frames / t < MIN_FPS ? slow + 1 : 0
        t = frames = 0
        if (slow >= 2) {
          lite = true
          localStorage.setItem(KEY + '-auto', '1')
          apply()
          return
        }
      }
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}

apply()
if (mode === 'auto' && !lite) watch()
