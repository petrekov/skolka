import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { xmasAmbient } from '../../audio/songs'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import './zvyky.css'

// Na závěr si všichni zazpívají koledu Půjdem spolu do Betléma (lidová píseň).
// Hraje nahrávka /audio/betlem.mp3 – když chybí, hraje jen tichý vánoční podkres
// a zpívá se s paní učitelkou.

export default function Carol(_: StationProps) {
  const nav = useNavigate()
  const [singing, setSinging] = useState(false)

  useEffect(() => {
    setMusicVolume(0.35)
    music.play(xmasAmbient)
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  const sing = () => {
    sfx.sparkle()
    setSinging(true)
    setMusicVolume(0.7)
    music.play(xmasAmbient, { key: 'betlem' })
  }

  return (
    <div className="layer v-bg z-carol" style={{ backgroundImage: 'url(/img/zvyky/betlem.webp)' }}>
      <Snow count={90} opacity={0.75} />
      <span className="z-star-glow" />
      <div className="top-banner center" style={{ gap: '1.2vmin' }}>
        <h1 className="title v-title">Půjdem spolu do Betléma</h1>
        <p className="subtitle">{singing ? 'Zpíváme všichni spolu!' : 'Na závěr si všichni společně zazpíváme koledu.'}</p>
      </div>
      {!singing && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto', marginTop: '34vh' }} onClick={sing}>
            Zpívat
          </button>
        </div>
      )}
      {singing && (
        <button className="big-btn green next-btn z-late" onClick={() => nav('/')}>
          Konec
        </button>
      )}
    </div>
  )
}
