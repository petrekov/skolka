import { useEffect, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { finalePolka } from '../../audio/songs'
import Snow from '../../components/Snow'
import Cert from './Cert'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const TREATS = ['🍬', '🍎', '🍊', '🥜', '🍫', '🍭', '🍪', '⭐']

export default function Finale(_: StationProps) {
  const [beat, setBeat] = useState(0)
  useEffect(() => {
    sfx.tada()
    music.play(finalePolka, 'konec')
    const t = setInterval(() => setBeat((b) => b + 1), 60000 / finalePolka.bpm)
    return () => {
      clearInterval(t)
      music.stop()
    }
  }, [])
  const wave = beat % 2 ? 30 : -25

  return (
    <div className="layer center" style={{ gap: '2vmin' }}>
      <Snow />
      {TREATS.map((t, i) => (
        <span
          key={i}
          className="emoji"
          style={{
            position: 'absolute',
            fontSize: '9vmin',
            left: `${6 + ((i * 37) % 88)}%`,
            top: `${10 + ((i * 53) % 70)}%`,
            animation: `floaty ${2.5 + (i % 3) * 0.6}s ease-in-out ${-i * 0.4}s infinite`,
            opacity: 0.85,
          }}
        >
          {t}
        </span>
      ))}
      <h1 className="title done-badge" style={{ position: 'relative' }}>
        Hurá! Čert vrátil košík!
      </h1>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: '4vmin' }}>
        <span className="emoji" style={{ fontSize: '24vmin', animation: 'floaty 3s ease-in-out infinite' }}>
          🎅
        </span>
        <div style={{ width: '34vmin', height: '44vmin' }}>
          <Cert pose={{ lS: 35, lE: -75, rS: 150, rE: wave, rot: beat % 2 ? 4 : -4 }} />
        </div>
        <span className="emoji" style={{ fontSize: '22vmin', animation: 'floaty 3s ease-in-out -1.5s infinite' }}>
          🧺
        </span>
        <span className="emoji" style={{ fontSize: '18vmin', animation: 'floaty 3s ease-in-out -0.7s infinite' }}>
          👼
        </span>
      </div>
      <p className="subtitle" style={{ position: 'relative' }}>
        Jste moc šikovné děti! <span className="emoji">⭐</span>
      </p>
    </div>
  )
}
