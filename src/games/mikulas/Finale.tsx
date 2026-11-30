import { useEffect, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { finalePolka } from '../../audio/songs'
import Snow from '../../components/Snow'
import CertImg from './CertImg'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

// Finále: Lucifer prohlásí děti za své čestné čertíky. Hraje celý kankán.
const LINES = [
  'Prokázali jste, že na to máte!',
  'Od dnešního dne jste moji čestní čertíci.',
  'Další úkoly najdete v dopisech ve třídě.',
]
const DANCE = ['nahoru', 'skok', 'tocime', 'mavej', 'rohy', 'netopyr']
const BEAT_MS = 60000 / 90 // polovina tempa kankánu (~180 BPM)

export default function Finale(_: StationProps) {
  const [beat, setBeat] = useState(0)

  useEffect(() => {
    sfx.tada()
    music.play(finalePolka, { key: 'tanec' })
    for (const p of DANCE) new Image().src = `/img/cert/${p}.webp`
    const t = setInterval(() => setBeat((b) => b + 1), BEAT_MS)
    return () => {
      clearInterval(t)
      music.stop()
    }
  }, [])

  // každé 2 doby jiná taneční póza, na lichou dobu poskok
  const pose = DANCE[Math.floor(beat / 2) % DANCE.length]
  const hop = beat % 2 === 1

  return (
    <div className="layer center hell-bg finale">
      <Snow count={110} opacity={0.95} color="#ffd36a" rise />

      <div className="finale-head">
        <img className="finale-star" src="/img/ui/star.webp" alt="" draggable={false} />
        <h1 className="title done-badge">Zvládli jste to!</h1>
      </div>

      <div className="letter scroll short finale-scroll">
        {LINES.map((l, i) => (
          <p key={i} className={'letter-line' + (i === 0 ? ' hello' : '')} style={{ animationDelay: `${0.6 + i * 0.8}s` }}>
            {l}
          </p>
        ))}
        <p className="letter-line sign" style={{ animationDelay: `${0.6 + LINES.length * 0.8}s` }}>
          — Lucifer, vládce pekel
        </p>
      </div>

      <img className="lucifer-jump" src="/img/ui/lucifer-skok.webp" alt="Lucifer" draggable={false} />

      <div className="finale-cert">
        <CertImg
          pose={pose}
          style={{
            transform: hop ? 'translateY(-8%) rotate(4deg)' : 'rotate(-4deg)',
            transition: 'transform 0.2s cubic-bezier(.34,1.5,.64,1)',
            transformOrigin: '50% 100%',
          }}
        />
      </div>
    </div>
  )
}
