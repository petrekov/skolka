import { useEffect, useState, type CSSProperties } from 'react'
import { music, sfx } from '../../audio/engine'
import { devilPolka } from '../../audio/songs'
import CertImg from './CertImg'
import SideFire from './SideFire'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const DANCE_SECONDS = 90
// Kankán (public/audio/tanec.mp3) má ~180 BPM; čert se hýbe na každou druhou dobu.
const BPM = 90

// Pohyb obrázku do rytmu (sudá/lichá doba).
type Move = 'bounce' | 'flip' | 'wobble' | 'pulse' | 'squat' | 'jump' | 'flap'
function moveStyle(m: Move, odd: boolean): CSSProperties {
  const t = (x: string) => ({ transform: x })
  switch (m) {
    case 'bounce':
      return t(odd ? 'translateY(-3%)' : 'none')
    case 'flip':
      return t(`scaleX(${odd ? -1 : 1}) translateY(${odd ? '-2%' : '0'})`)
    case 'wobble':
      return t(`rotate(${odd ? 6 : -6}deg)`)
    case 'pulse':
      return t(`scale(${odd ? 1.07 : 1})`)
    case 'squat':
      return t(odd ? 'scaleY(0.9)' : 'none')
    case 'jump':
      return t(odd ? 'translateY(-12%)' : 'none')
    case 'flap':
      return t(`scaleX(${odd ? 1.08 : 0.96}) rotate(${odd ? 3 : -3}deg)`)
  }
}

// Obrázky: public/img/cert/<img>.webp (z archu assets-src/cert-pozy.png)
export const POSES: { label: string; icon: string; img: string; move: Move }[] = [
  { label: 'Ruce nahoru!', icon: '🙌', img: 'nahoru', move: 'bounce' },
  { label: 'Dupej!', icon: '🐾', img: 'dupej', move: 'flip' },
  { label: 'Čertí rohy!', icon: '😈', img: 'rohy', move: 'wobble' },
  { label: 'Tleskáme!', icon: '👏', img: 'tleskej', move: 'pulse' },
  { label: 'Vrtíme ocáskem!', icon: '😜', img: 'ocasek', move: 'wobble' },
  { label: 'Na jedné noze!', icon: '🦩', img: 'noha', move: 'wobble' },
  { label: 'Strašíme: BÚ!', icon: '👻', img: 'bu', move: 'pulse' },
  { label: 'Dřepy!', icon: '⬇️', img: 'drep', move: 'squat' },
  { label: 'Mávej!', icon: '👋', img: 'mavej', move: 'wobble' },
  { label: 'Skáčeme!', icon: '🦘', img: 'skok', move: 'jump' },
  { label: 'Letí netopýr!', icon: '🦇', img: 'netopyr', move: 'flap' },
  { label: 'Točíme se!', icon: '🌀', img: 'tocime', move: 'flip' },
]

export default function Dance({ onDone }: StationProps) {
  const [phase, setPhase] = useState<'ready' | 'dance' | 'done'>('ready')
  const [beat, setBeat] = useState(0)
  const [slow, setSlow] = useState(true)
  const beatsPerPose = slow ? 12 : 6
  const beatMs = 60000 / BPM
  const elapsed = (beat * beatMs) / 1000

  useEffect(() => {
    // načíst všechny pózy předem, ať se při změně nebliká
    for (const p of POSES) new Image().src = `/img/cert/${p.img}.webp`
    return () => music.stop()
  }, [])

  useEffect(() => {
    if (phase !== 'dance') return
    const t = setInterval(() => setBeat((b) => b + 1), beatMs)
    return () => clearInterval(t)
  }, [phase, beatMs])

  useEffect(() => {
    if (phase === 'dance' && elapsed >= DANCE_SECONDS) {
      music.stop()
      sfx.tada()
      setPhase('done')
    }
  }, [phase, elapsed])

  // jiskřička a "pop" při každé nové póze
  const poseNo = Math.floor(beat / beatsPerPose)
  useEffect(() => {
    if (phase === 'dance' && poseNo > 0) sfx.sparkle()
  }, [poseNo, phase])

  const start = () => {
    setBeat(0)
    music.play(devilPolka, { key: 'tanec' })
    setPhase('dance')
  }

  const poseIdx = Math.floor(beat / beatsPerPose) % POSES.length
  const pose = POSES[poseIdx]
  const shown = phase === 'dance' ? pose : phase === 'done' ? POSES[0] : POSES[8]
  const pct = Math.min(100, (elapsed / DANCE_SECONDS) * 100)
  const beatsLeft = beatsPerPose - (beat % beatsPerPose)
  const next = POSES[(poseIdx + 1) % POSES.length]
  const odd = beat % 2 === 1

  return (
    <div className="layer">
      <div className={'dance-stage' + (phase === 'dance' && odd ? ' beat' : '')}>
        <div className="dance-light" style={{ left: '10%' }} />
        <div className="dance-light" style={{ right: '10%', animationDelay: '-2s' }} />
      </div>
      <SideFire side="left" beat={phase === 'dance' ? beat : -1} />
      <SideFire side="right" beat={phase === 'dance' ? beat : -1} />

      {phase === 'dance' && (
        <>
          <div key={poseIdx} className="pose-label title">
            {pose.label}
          </div>
          {beatsLeft <= 4 && elapsed + (beatsLeft * beatMs) / 1000 < DANCE_SECONDS && (
            <div className="next-pose">
              <span>Pozor, teď!</span>
              <CertImg pose={next.img} />
            </div>
          )}
        </>
      )}

      <div className="dance-cert">
        <div key={phase === 'dance' ? poseIdx : phase} className="pose-pop">
          <CertImg pose={shown.img} style={{ ...moveStyle(shown.move, phase !== 'ready' && beat % 2 === 1), transition: 'transform 0.22s cubic-bezier(.34,1.5,.64,1)', transformOrigin: '50% 100%' }} />
        </div>
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ gap: '3vmin', justifyContent: 'flex-start', paddingTop: '5vmin' }}>
          <h1 className="title">Tancujeme s čertem!</h1>
          <p className="subtitle">Dělejte všechno, co čert.</p>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: '3vmin', marginBottom: '6vmin', alignItems: 'center' }}>
            <button className="big-btn" onClick={start}>
              Tancovat ▶
            </button>
          </div>
        </div>
      )}

      {phase === 'dance' && (
        <>
          <div className="progress">
            <i style={{ clipPath: `inset(0 ${100 - pct * 0.86 - 7}% 0 0)` }} />
            <b className="emoji" style={{ left: `${7 + pct * 0.86}%` }}>
              😈
            </b>
          </div>
          <button
            className={'pill-btn' + (false ? ' on' : '')}
            onClick={() => setSlow((s) => !s)}
            title="Jak dlouho drží čert jednu pózu"
          >
            {slow ? '🐢 pomalu' : '🐇 rychle'}
          </button>
        </>
      )}

      {phase === 'done' && (
        <>
          <div className="top-banner center">
            <h1 className="title done-badge">
              Výborně! <span className="emoji">🎉</span>
            </h1>
            <p className="subtitle">Čert je celý udýchaný.</p>
          </div>
          <button className="big-btn next-btn" onClick={onDone}>
            Dál ▶
          </button>
        </>
      )}
    </div>
  )
}
