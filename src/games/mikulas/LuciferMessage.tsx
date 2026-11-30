import { useEffect } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { devilPolka } from '../../audio/songs'
import Snow from '../../components/Snow'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

// Krátká zpráva po rozfoukání ohně: Lucifer je zahřátý a zve děti k tanci.
const LINES = [
  '# Děkuji, děti!',
  'Oheň v pekle zase hoří a mně je konečně krásně teplo.',
  'Mám takovou radost, že si z toho vyskočím!',
  'Pojďte si se mnou a s mým čertíkem zatančit!',
]

export default function LuciferMessage({ onDone }: StationProps) {
  useEffect(() => {
    sfx.tada()
    setMusicVolume(0.35)
    music.play(devilPolka, { key: 'tanec' })
    new Image().src = '/img/ui/lucifer-skok.webp'
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  return (
    <div className="layer center hell-bg">
      <Snow count={60} opacity={0.9} color="#ffb04a" rise />
      <div className="letter scroll short">
        {LINES.map((raw, i) => (
          <p key={i} className={'letter-line' + (raw.startsWith('# ') ? ' hello' : '')} style={{ animationDelay: `${0.3 + i * 0.7}s` }}>
            {raw.replace(/^# /, '')}
          </p>
        ))}
        <p className="letter-line sign" style={{ animationDelay: `${0.3 + LINES.length * 0.7}s` }}>
          — Lucifer, vládce pekel
        </p>
      </div>
      <img
        className="lucifer-jump"
        src="/img/ui/lucifer-skok.webp"
        onError={(e) => {
          const img = e.currentTarget
          if (!img.src.endsWith('/img/ui/lucifer.webp')) img.src = '/img/ui/lucifer.webp'
        }}
        alt="Lucifer"
        draggable={false}
      />
      <button className="big-btn next-btn" onClick={onDone}>
        Tancovat
      </button>
    </div>
  )
}
