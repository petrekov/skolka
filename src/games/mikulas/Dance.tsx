import { useEffect, useState } from 'react'
import { music, sfx } from '../../audio/engine'
import { devilPolka } from '../../audio/songs'
import Cert, { type Pose } from './Cert'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

const DANCE_SECONDS = 180
const BPM = devilPolka.bpm

type P = Partial<Pose>
const HIPS: P = { lS: 35, lE: -75, rS: 35, rE: -75 }
const SQUAT: P = { y: 44, lH: 50, lK: -100, rH: 50, rK: -100 }
const ARMS_OUT: P = { lS: 90, lE: 0, rS: 90, rE: 0 }

export const POSES: { label: string; icon: string; frames: P[] }[] = [
  { label: 'Ruce nahoru!', icon: '🙌', frames: [{ lS: 145, lE: 10, rS: 145, rE: 10 }, { lS: 155, lE: -8, rS: 155, rE: -8, y: -8 }] },
  { label: 'Dupej!', icon: '🐾', frames: [{ ...HIPS, lH: 30, lK: -65, rot: 3 }, HIPS, { ...HIPS, rH: 30, rK: -65, rot: -3 }, HIPS] },
  { label: 'Čertí rohy!', icon: '😈', frames: [{ lS: 150, lE: 60, rS: 150, rE: 60, head: -8 }, { lS: 150, lE: 60, rS: 150, rE: 60, head: 8 }] },
  { label: 'Tleskáme!', icon: '👏', frames: [{ lS: 10, lE: -100, rS: 10, rE: -100 }, { lS: 42, lE: -60, rS: 42, rE: -60 }] },
  { label: 'Vrtíme ocáskem!', icon: '😜', frames: [{ ...HIPS, rot: 8, tail: 35 }, { ...HIPS, rot: -8, tail: -30 }] },
  { label: 'Na jedné noze!', icon: '🦩', frames: [{ ...ARMS_OUT, lH: 65, lK: -115, rot: -4 }, { lS: 100, lE: 0, rS: 82, rE: 0, lH: 65, lK: -115, rot: -1 }] },
  { label: 'Strašíme: BÚ!', icon: '👻', frames: [{ lS: 125, lE: 45, rS: 125, rE: 45, mouth: 'open', y: -6 }, { lS: 116, lE: 30, rS: 116, rE: 30, mouth: 'open' }] },
  { label: 'Dřepy!', icon: '⬇️', frames: [{ ...SQUAT, ...ARMS_OUT }, { ...SQUAT, ...ARMS_OUT }, { lS: 150, lE: 0, rS: 150, rE: 0, y: -6 }, { lS: 150, lE: 0, rS: 150, rE: 0 }] },
  { label: 'Mávej!', icon: '👋', frames: [{ lS: 35, lE: -75, rS: 150, rE: 30 }, { lS: 35, lE: -75, rS: 150, rE: -25 }] },
  { label: 'Skáčeme!', icon: '🦘', frames: [{ y: -55, lS: 145, lE: 0, rS: 145, rE: 0, lH: 18, lK: -35, rH: 18, rK: -35 }, { y: 14, lS: 40, lE: -20, rS: 40, rE: -20, lH: 22, lK: -42, rH: 22, rK: -42 }] },
  { label: 'Letí netopýr!', icon: '🦇', frames: [{ lS: 105, lE: 25, rS: 105, rE: 25, rot: -6 }, { lS: 72, lE: -18, rS: 72, rE: -18, rot: 6 }] },
  { label: 'Točíme se!', icon: '🌀', frames: [{ ...ARMS_OUT, flip: 1 }, { ...ARMS_OUT, flip: -1 }] },
]

export default function Dance({ onDone }: StationProps) {
  const [phase, setPhase] = useState<'ready' | 'dance' | 'done'>('ready')
  const [beat, setBeat] = useState(0)
  const [slow, setSlow] = useState(true)
  const beatsPerPose = slow ? 16 : 8
  const beatMs = 60000 / BPM
  const elapsed = (beat * beatMs) / 1000

  useEffect(() => () => music.stop(), [])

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

  const start = () => {
    setBeat(0)
    music.play(devilPolka, 'tanec')
    setPhase('dance')
  }

  const poseIdx = Math.floor(beat / beatsPerPose) % POSES.length
  const pose = POSES[poseIdx]
  const frame = phase === 'dance' ? pose.frames[beat % pose.frames.length] : phase === 'done' ? POSES[0].frames[beat % 2] : {}
  const pct = Math.min(100, (elapsed / DANCE_SECONDS) * 100)

  return (
    <div className="layer">
      <div className="dance-stage">
        <div className="dance-light" style={{ left: '10%' }} />
        <div className="dance-light" style={{ right: '10%', animationDelay: '-2s' }} />
      </div>

      {phase === 'dance' && (
        <>
          <div key={poseIdx} className="pose-label">
            <span className="emoji">{pose.icon}</span>
            {pose.label}
          </div>
          <div className="dance-side emoji" style={{ left: '9vmin', transform: `translateY(-50%) rotate(${beat % 2 ? -12 : 12}deg)` }}>
            🔥
          </div>
          <div className="dance-side emoji" style={{ right: '14vmin', transform: `translateY(-50%) rotate(${beat % 2 ? 12 : -12}deg)` }}>
            🔥
          </div>
        </>
      )}

      <div className="dance-cert">
        <Cert pose={frame} />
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
            <i style={{ width: `${pct}%` }} />
            <b className="emoji" style={{ left: `${pct}%` }}>
              😈
            </b>
          </div>
          <button
            className="tb-btn"
            style={{ position: 'absolute', left: 16, bottom: 16, width: 'auto', borderRadius: 999, padding: '0 18px', fontFamily: 'var(--font)', fontSize: 20, fontWeight: 700 }}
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
