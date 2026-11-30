import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isMuted, music, setMuted, sfx, unlockAudio } from '../../audio/engine'
import Snow from '../../components/Snow'
import Cert from './Cert'
import Letter from './Letter'
import Dance from './Dance'
import Fire from './Fire'
import Cauldron from './Cauldron'
import Finale from './Finale'

export type StationProps = { onDone: () => void }

const STATIONS = [
  { name: 'Dopis', icon: '✉️', C: Letter },
  { name: 'Tanec', icon: '💃', C: Dance },
  { name: 'Oheň', icon: '🔥', C: Fire },
  { name: 'Kotlík', icon: '🫕', C: Cauldron },
  { name: 'Konec', icon: '🎁', C: Finale },
]

export default function MikulasGame() {
  const nav = useNavigate()
  const [started, setStarted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [runKey, setRunKey] = useState(0)
  const [mute, setMute] = useState(isMuted())

  const go = useCallback((i: number) => {
    if (i < 0 || i >= STATIONS.length) return
    setIdx(i)
    setRunKey((k) => k + 1)
  }, [])

  const start = () => {
    unlockAudio()
    sfx.tada()
    setStarted(true)
    requestWakeLock()
  }

  // klávesnice: šipky, F = celá obrazovka, M = ztlumit
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!started) return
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
      {!started ? (
        <div className="layer center" style={{ gap: '4vmin' }}>
          <Snow />
          <div style={{ width: '38vmin', position: 'relative' }}>
            <Cert pose={{ lS: 150, lE: 60, rS: 150, rE: 60 }} />
          </div>
          <h1 className="title" style={{ position: 'relative' }}>
            Mikulášská výprava
          </h1>
          <button className="big-btn" style={{ position: 'relative' }} onClick={start}>
            Začít ▶
          </button>
        </div>
      ) : (
        <Station key={runKey} onDone={() => go(idx + 1)} />
      )}

      <div className="toolbar">
        <button className="tb-btn" title="Domů" onClick={() => nav('/')}>
          🏠
        </button>
        {started && (
          <>
            <button className="tb-btn" title="Zpět (←)" disabled={idx === 0} onClick={() => go(idx - 1)}>
              ◀️
            </button>
            {STATIONS.map((s, i) => (
              <button key={s.name} className={'tb-dot' + (i === idx ? ' on' : '')} title={s.name} onClick={() => go(i)}>
                {i + 1}
              </button>
            ))}
            <button className="tb-btn" title="Znovu" onClick={() => go(idx)}>
              🔄
            </button>
            <button className="tb-btn" title="Dál (→)" disabled={idx === STATIONS.length - 1} onClick={() => go(idx + 1)}>
              ▶️
            </button>
          </>
        )}
        <button className="tb-btn" title="Zvuk (M)" onClick={toggleMute}>
          {mute ? '🔇' : '🔊'}
        </button>
        <button className="tb-btn" title="Celá obrazovka (F)" onClick={toggleFullscreen}>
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
