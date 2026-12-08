import { useEffect } from 'react'
import { isMuted, setMusicVolume } from '../../audio/engine'

/**
 * Přehraje nahraný hlas postavy (/audio/hlas/<name>.mp3), pokud soubor existuje.
 * Hudba se během mluvení ztiší. Když prohlížeč zvuk ještě blokuje, spustí se po prvním dotyku.
 */
/** Hlasitost podle postavy (kozel mluví hlubším, méně zřetelným hlasem – pouští se naplno). */
const VOLUME: Record<string, number> = { joulupukki: 1 }

export function useVoice(name?: string) {
  useEffect(() => {
    if (!name) return
    let alive = true
    let el: HTMLAudioElement | null = null
    const url = `/audio/hlas/${name}.mp3`
    const onTouch = () => {
      if (el && el.paused && !el.ended) void el.play().catch(() => {})
    }
    fetch(url, { method: 'HEAD' })
      .then((r) => {
        if (!alive || !r.ok || !(r.headers.get('content-type') ?? '').includes('audio')) return
        el = new Audio(url)
        el.muted = isMuted()
        el.volume = VOLUME[name] ?? 0.8 // hlasy jsou nahrané hlasitěji než hudba ve hrách
        el.onplay = () => setMusicVolume(0.12)
        el.onended = () => setMusicVolume(0.3)
        setTimeout(() => {
          if (!alive || !el) return
          el.play().catch(() => window.addEventListener('pointerdown', onTouch, { once: true }))
        }, 900)
      })
      .catch(() => {})
    return () => {
      alive = false
      window.removeEventListener('pointerdown', onTouch)
      el?.pause()
    }
  }, [name])
}
