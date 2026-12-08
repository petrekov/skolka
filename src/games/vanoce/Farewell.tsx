import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { magicWaltz } from '../../audio/songs'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import './vanoce.css'

// Rozloučení: všichni dárkonoši se sejdou u stromku, mávají dětem a děkují za splněné úkoly.

const LINES = ['Pomohli jste všem dárkonošům z celého světa.', 'Moc vám děkujeme – a veselé Vánoce!']

export default function Farewell(_: StationProps) {
  const nav = useNavigate()

  useEffect(() => {
    setMusicVolume(0.45)
    music.play(magicWaltz, { key: 'trepak' })
    sfx.tada()
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  return (
    <div className="layer v-bg v-farewell" style={{ backgroundImage: 'url(/img/vanoce/rozlouceni.webp)' }}>
      <Snow count={110} opacity={0.9} />
      <Snow count={40} opacity={0.9} color="#ffe08a" rise />

      <div className="top-banner center v-farewell-head">
        <h1 className="title v-title done-badge">Děkujeme, Chobotničky!</h1>
        {LINES.map((l, i) => (
          <p key={i} className="subtitle v-farewell-line" style={{ animationDelay: `${0.8 + i * 1.2}s` }}>
            {l}
          </p>
        ))}
      </div>

      <button className="big-btn green next-btn" onClick={() => nav('/')}>
        Konec
      </button>
    </div>
  )
}
