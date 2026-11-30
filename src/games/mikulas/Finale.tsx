import { useEffect, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { finalePolka } from '../../audio/songs'
import Snow from '../../components/Snow'
import CertImg from './CertImg'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const TREATS = ['bonbony', 'jablicka', 'hvezda', 'darky', 'bonbony', 'jablicka', 'hvezda', 'darky']
const pic = (n: string) => `/img/dopis/${n}.webp`

export default function Finale(_: StationProps) {
  const [beat, setBeat] = useState(0)
  useEffect(() => {
    sfx.tada()
    music.play(finalePolka, { key: 'tanec' })
    const t = setInterval(() => setBeat((b) => b + 1), 60000 / finalePolka.bpm)
    return () => {
      clearInterval(t)
      music.stop()
    }
  }, [])

  return (
    <div className="layer center" style={{ gap: '2vmin' }}>
      <Snow />
      {TREATS.map((t, i) => (
        <img
          key={i}
          src={pic(t)}
          alt=""
          style={{
            position: 'absolute',
            width: '10vmin',
            left: `${6 + ((i * 37) % 88)}%`,
            top: `${10 + ((i * 53) % 70)}%`,
            animation: `floaty ${2.5 + (i % 3) * 0.6}s ease-in-out ${-i * 0.4}s infinite`,
            opacity: 0.85,
          }}
        />
      ))}
      <h1 className="title done-badge" style={{ position: 'relative' }}>
        Hurá! Čert vrátil košík!
      </h1>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: '4vmin' }}>
        <img src={pic('mikulas')} alt="" style={{ height: '40vmin', animation: 'floaty 3s ease-in-out 0s infinite' }} />
        <div style={{ width: '30vmin', height: '40vmin' }}>
          <CertImg pose="mavej" style={{ transform: `rotate(${beat % 2 ? 5 : -5}deg)`, transition: 'transform 0.3s' }} />
        </div>
        <img src={pic('kosik')} alt="" style={{ height: '26vmin', animation: 'floaty 3s ease-in-out -1.5s infinite' }} />
        <img src={pic('andel')} alt="" style={{ height: '30vmin', animation: 'floaty 3s ease-in-out -0.7s infinite' }} />
      </div>
      <p className="subtitle" style={{ position: 'relative' }}>
        Jste moc šikovné děti! <span className="emoji">⭐</span>
      </p>
    </div>
  )
}
