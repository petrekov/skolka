import { useCallback, useEffect, useState } from 'react'
import { isMuted, music, setMuted, unlockAudio } from '../../audio/engine'
import Letter from './Letter'
import Dance from './Dance'
import Fire from './Fire'
import Cauldron from './Cauldron'
import Finale from './Finale'
import LuciferMessage from './LuciferMessage'

export type StationProps = { onDone: () => void }

const STATIONS = [
  { name: 'Dopis', C: Letter },
  { name: 'Oheň', C: Fire },
  { name: 'Zpráva', C: LuciferMessage },
  { name: 'Tanec', C: Dance },
  { name: 'Lektvar', C: Cauldron },
  { name: 'Konec', C: Finale },
]

export default function MikulasGame() {
  const [idx, setIdx] = useState(0)
  const [runKey, setRunKey] = useState(0)
  const [mute, setMute] = useState(isMuted())

  const go = useCallback((i: number) => {
    if (i < 0 || i >= STATIONS.length) return
    setIdx(i)
    setRunKey((k) => k + 1)
  }, [])

  // Prohlížeč pustí zvuk až po prvním dotyku/kliknutí – pak se rozjede i hudba stanoviště.
  useEffect(() => {
    const first = () => {
      unlockAudio()
      requestWakeLock()
    }
    window.addEventListener('pointerdown', first, { capture: true })
    window.addEventListener('keydown', first, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', first, { capture: true })
      window.removeEventListener('keydown', first, { capture: true })
    }
  }, [])

  // klávesnice: šipky, F = celá obrazovka, M = ztlumit
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(idx + 1)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(idx - 1)
      if (e.key.toLowerCase() === 'f') toggleFullscreen()
      if (e.key.toLowerCase() === 'm') toggleMute()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => () => music.stop(), [])

  const toggleMute = () => {
    setMuted(!isMuted())
    setMute(isMuted())
  }

  const Station = STATIONS[idx].C

  return (
    <div className="screen">
      <Station key={runKey} onDone={() => go(idx + 1)} />

      <div className="toolbar">
        <button className="tb-btn" title="Zpět (←)" disabled={idx === 0} onClick={() => go(idx - 1)}>
          ‹
        </button>
        {STATIONS.map((s, i) => (
          <button key={s.name} className={'tb-dot' + (i === idx ? ' on' : '')} title={s.name} onClick={() => go(i)}>
            {i + 1}
          </button>
        ))}
        <button className="tb-btn" title="Dál (→)" disabled={idx === STATIONS.length - 1} onClick={() => go(idx + 1)}>
          ›
        </button>
        <button className="tb-btn small" title="Znovu" onClick={() => go(idx)}>
          ↻
        </button>
        <button className="tb-btn small" title="Zvuk (M)" onClick={toggleMute}>
          {mute ? '✕' : '♪'}
        </button>
        <button className="tb-btn small" title="Celá obrazovka (F)" onClick={toggleFullscreen}>
          ⛶
        </button>
      </div>
    </div>
  )
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.().catch(() => {})
}

async function requestWakeLock() {
  try {
    await (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<unknown> } }).wakeLock?.request('screen')
  } catch {
    /* není podporováno */
  }
}
