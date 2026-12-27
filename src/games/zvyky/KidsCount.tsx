import { useEffect, useState } from 'react'
import { music, setMusicVolume, sfx, type Song } from '../../audio/engine'
import { countSong } from '../../audio/places'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import { MAX_KIDS, getKids, setKids } from './kids'
import './zvyky.css'

// Úvod: paní učitelka zadá na „kalkulačce“, kolik je dnes dětí.
// Podle toho se vykrajuje tolik perníčků a hází tolik střevíčků.

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']

type Props = StationProps & { title?: string; bg?: string; snow?: boolean; song?: Song }

export default function KidsCount({ onDone, title = 'Vánoční zvyky', bg = '/img/zvyky/strevic-pokoj.webp', snow = true, song = countSong }: Props) {
  const [typed, setTyped] = useState(() => String(getKids()))
  const [fresh, setFresh] = useState(true) // první stisk číslice přepíše předvyplněné číslo

  useEffect(() => {
    setMusicVolume(0.4)
    music.play(song)
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [song])

  const n = Math.min(MAX_KIDS, Number(typed || 0))
  const press = (k: string) => {
    if (k === 'ok') {
      if (!n) return
      setKids(n)
      sfx.sparkle()
      onDone()
      return
    }
    sfx.pop(1.2)
    if (k === 'del') setTyped((t) => (fresh ? '' : t.slice(0, -1)))
    else setTyped((t) => (fresh || t === '0' ? k : t + k).slice(0, 2))
    setFresh(false)
  }

  return (
    <div className="layer v-bg" style={{ backgroundImage: `url(${bg})` }}>
      {snow && <Snow count={60} opacity={0.6} />}
      <div className="top-banner center" style={{ gap: '1vmin' }}>
        <h1 className="title v-title">{title}</h1>
        <p className="subtitle">Kolik je nás dnes ve třídě?</p>
      </div>
      <div className="layer center" style={{ pointerEvents: 'none' }}>
        <div className="z-keypad" style={{ pointerEvents: 'auto' }}>
          <div className={'z-keypad-display' + (fresh ? ' fresh' : '')}>{typed || <span className="z-dim">0</span>}</div>
          {KEYS.map((k) => (
            <button
              key={k}
              className={'z-key ' + k}
              disabled={k === 'ok' && !n}
              onClick={() => press(k)}
              title={k === 'del' ? 'Smazat' : undefined}
            >
              {k === 'del' ? '←' : k === 'ok' ? 'OK' : k}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
