import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { music, unlockAudio } from './audio/engine'
import { xmasAmbient } from './audio/songs'
import Snow from './components/Snow'
import { toggleFullscreen } from './components/GameShell'

// Čertovský úkol (Mikuláš) už na úvodní stránce není, hra zůstává dostupná na adrese /mikulas.
const GAMES = [
  { to: '/vanoce', title: 'Vánoce', img: '/img/vanoce/jezisek.webp', kind: 'vanoce' },
  { to: '/zvyky', title: 'Vánoční zvyky', img: '/img/zvyky/karta.webp', kind: 'vanoce zvyky' },
]

/** Výběr hry. */
export default function Home() {
  const nav = useNavigate()

  useEffect(() => {
    music.play(xmasAmbient)
    const first = () => unlockAudio()
    window.addEventListener('pointerdown', first, { capture: true, once: true })
    return () => {
      music.stop()
      window.removeEventListener('pointerdown', first, { capture: true })
    }
  }, [])

  return (
    <div className="screen home">
      <Snow count={90} opacity={0.8} />
      <div className="layer center home-inner">
        <h1 className="title home-title">Hry pro Chobotničky</h1>
        <div className="home-grid">
          {GAMES.map((g) => (
            <button key={g.to} className={'game-card ' + g.kind} onClick={() => nav(g.to)}>
              <span className="game-card-art">
                <img src={g.img} alt="" draggable={false} />
              </span>
              <span className="game-card-title">{g.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="toolbar">
        <button className="tb-btn small" title="Celá obrazovka (F)" onClick={toggleFullscreen}>
          ⛶
        </button>
      </div>
    </div>
  )
}
