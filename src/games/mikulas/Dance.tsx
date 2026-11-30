import { useEffect, useState, type CSSProperties } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { mountainKing } from '../../audio/songs'
import CertImg from './CertImg'
import SideFire from './SideFire'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

// Hudba: Grieg – V jeskyni krále hor (public/audio/grieg.mp3). Skladba sama zrychluje,
// tanec bere úsek 0:52–2:22 (90 s): začne pomalu, graduje a na konci je chaos.
const MUSIC_START = 52
const MUSIC_END = 142
const DANCE_SECONDS = MUSIC_END - MUSIC_START
const DANCE_GAIN = 1.8 // zesílení nahrávky (vrcholy hlídá kompresor)

// naměřené tempo nahrávky (čas v s → údery za minutu)
const TEMPO: [number, number][] = [
  [50, 105],
  [60, 115],
  [70, 122],
  [80, 135],
  [90, 145],
  [97, 165],
  [105, 175],
  [115, 190],
  [125, 205],
  [142, 215],
]
function bpmAt(t: number) {
  if (t <= TEMPO[0][0]) return TEMPO[0][1]
  for (let i = 1; i < TEMPO.length; i++)
    if (t <= TEMPO[i][0]) {
      const [t0, b0] = TEMPO[i - 1]
      const [t1, b1] = TEMPO[i]
      return b0 + ((b1 - b0) * (t - t0)) / (t1 - t0)
    }
  return TEMPO[TEMPO.length - 1][1]
}

// počet dob od začátku tance v daném čase hudby
const DT = 0.05
const BEATS: number[] = [0]
for (let t = MUSIC_START; t < MUSIC_END + 5; t += DT) BEATS.push(BEATS[BEATS.length - 1] + (bpmAt(t) / 60) * DT)
function beatAt(t: number) {
  const i = Math.max(0, Math.min(BEATS.length - 2, (t - MUSIC_START) / DT))
  const k = Math.floor(i)
  return BEATS[k] + (BEATS[k + 1] - BEATS[k]) * (i - k)
}
function timeOfBeat(b: number) {
  let t = MUSIC_START
  while (t < MUSIC_END && beatAt(t) < b) t += 0.1
  return t
}

// kolik dob drží čert jednu pózu podle toho, jak daleko je hudba (0–1)
const beatsPerPose = (p: number) => (p < 0.2 ? 12 : p < 0.4 ? 8 : p < 0.6 ? 6 : p < 0.75 ? 4 : p < 0.88 ? 2 : 1)

// dopředu spočítaný rozpis: na které době začíná každá další póza
const CHANGES: number[] = (() => {
  const total = beatAt(MUSIC_END)
  const out = [0]
  let b = 0
  while (b < total) {
    b += beatsPerPose((timeOfBeat(b) - MUSIC_START) / DANCE_SECONDS)
    out.push(b)
  }
  return out
})()

// Pohyb obrázku do rytmu (sudá/lichá doba).
type Move = 'bounce' | 'flip' | 'wobble' | 'pulse' | 'squat' | 'jump' | 'flap'
function moveTransform(m: Move, odd: boolean): string {
  switch (m) {
    case 'bounce':
      return odd ? 'translateY(-3%)' : ''
    case 'flip':
      return `scaleX(${odd ? -1 : 1}) translateY(${odd ? '-2%' : '0'})`
    case 'wobble':
      return `rotate(${odd ? 6 : -6}deg)`
    case 'pulse':
      return `scale(${odd ? 1.07 : 1})`
    case 'squat':
      return odd ? 'scaleY(0.9)' : ''
    case 'jump':
      return odd ? 'translateY(-12%)' : ''
    case 'flap':
      return `scaleX(${odd ? 1.08 : 0.96}) rotate(${odd ? 3 : -3}deg)`
  }
}

// Obrázky: public/img/cert/<img>.webp
export const POSES: { label: string; img: string; move: Move }[] = [
  { label: 'Ruce nahoru!', img: 'nahoru', move: 'bounce' },
  { label: 'Dupej!', img: 'dupej', move: 'flip' },
  { label: 'Čertí rohy!', img: 'rohy', move: 'wobble' },
  { label: 'Tleskáme!', img: 'tleskej', move: 'pulse' },
  { label: 'Vrtíme ocáskem!', img: 'ocasek', move: 'wobble' },
  { label: 'Na jedné noze!', img: 'noha', move: 'wobble' },
  { label: 'Strašíme: BÚ!', img: 'bu', move: 'pulse' },
  { label: 'Dřepy!', img: 'drep', move: 'squat' },
  { label: 'Mávej!', img: 'mavej', move: 'wobble' },
  { label: 'Skáčeme!', img: 'skok', move: 'jump' },
  { label: 'Letí netopýr!', img: 'netopyr', move: 'flap' },
  { label: 'Točíme se!', img: 'tocime', move: 'flip' },
]

// prvních 12 póz popořadě, pak pseudonáhodně (nikdy dvakrát stejná za sebou)
const ORDER: number[] = []
for (let n = 0; n < CHANGES.length + 1; n++) {
  if (n < POSES.length) ORDER.push(n)
  else {
    const r = Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1)
    const pick = Math.floor(r * (POSES.length - 1))
    const prev = ORDER[n - 1]
    ORDER.push(pick >= prev ? pick + 1 : pick)
  }
}

export default function Dance({ onDone }: StationProps) {
  const [phase, setPhase] = useState<'ready' | 'wait' | 'dance' | 'done'>('ready')
  const [beat, setBeat] = useState(0)

  useEffect(() => {
    // načíst všechny pózy předem, ať se při změně nebliká
    for (const p of POSES) new Image().src = `/img/cert/${p.img}.webp`
    // podkres před startem: tichý plíživý začátek stejné skladby
    // tanec hraje hlasitěji (nahrávka má tichý úvod)
    setMusicVolume(0.95)
    music.play(mountainKing, { key: 'grieg', gain: DANCE_GAIN })
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  // takt se bere přímo z přehrávané hudby
  useEffect(() => {
    if (phase !== 'wait' && phase !== 'dance') return
    let raf = 0
    let last = -1
    const loop = () => {
      const t = music.position
      if (t !== null && t >= MUSIC_START - 1) {
        if (t >= MUSIC_END) {
          // skladba dozní sama (finální akordy)
          sfx.tada()
          setPhase('done')
          return
        }
        const b = Math.floor(beatAt(Math.max(MUSIC_START, t)))
        if (b !== last) {
          last = b
          setBeat(b)
          setPhase('dance')
          music.setTempo(bpmAt(t) / 105) // jen pro syntézu, když chybí nahrávka
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  const start = () => {
    setBeat(0)
    music.play(mountainKing, { key: 'grieg', start: MUSIC_START, gain: DANCE_GAIN })
    setPhase('wait')
  }

  let poseNo = 0
  while (poseNo + 1 < CHANGES.length && CHANGES[poseNo + 1] <= beat) poseNo++
  const span = CHANGES[poseNo + 1] - CHANGES[poseNo]
  const beatsLeft = CHANGES[poseNo + 1] - beat
  const pose = POSES[ORDER[poseNo]]
  const next = POSES[ORDER[poseNo + 1]]
  const pct = Math.min(100, (beat / CHANGES[CHANGES.length - 1]) * 100)
  const chaos = span <= 2
  const odd = beat % 2 === 1
  const dancing = phase === 'dance'

  // jiskřička při každé nové póze (v chaosu už ne, to by bylo moc)
  useEffect(() => {
    if (dancing && poseNo > 0 && !chaos) sfx.sparkle()
  }, [poseNo, dancing, chaos])

  const shown = dancing ? pose : phase === 'done' ? POSES[0] : POSES[8]
  const transform = [moveTransform(shown.move, dancing && odd), dancing && chaos ? `rotate(${odd ? 10 : -10}deg)` : ''].join(' ').trim() || 'none'
  const imgStyle: CSSProperties = {
    transform,
    transition: `transform ${chaos ? 0.12 : 0.22}s cubic-bezier(.34,1.5,.64,1)`,
    transformOrigin: '50% 100%',
  }

  return (
    <div className="layer">
      <div className={'dance-stage' + (dancing && odd ? ' beat' : '') + (dancing && chaos ? ' chaos' : '')}>
        <div className="dance-light" style={{ left: '10%' }} />
        <div className="dance-light" style={{ right: '10%', animationDelay: '-2s' }} />
      </div>
      <SideFire side="left" beat={dancing ? beat : -1} />
      <SideFire side="right" beat={dancing ? beat : -1} />

      {dancing && (
        <>
          <div key={poseNo} className={'pose-label title' + (chaos ? ' chaos' : '')}>
            {span === 1 ? 'Rychle, rychle!' : pose.label}
          </div>
          {span >= 6 && beatsLeft <= 3 && poseNo + 2 < CHANGES.length && (
            <div className="next-pose">
              <span>Pozor, teď!</span>
              <CertImg pose={next.img} />
            </div>
          )}
        </>
      )}

      <div className={'dance-cert' + (phase === 'ready' || phase === 'wait' ? ' side' : '')}>
        <div key={dancing ? poseNo : phase} className="pose-pop">
          <CertImg pose={shown.img} style={imgStyle} />
        </div>
      </div>

      {(phase === 'ready' || phase === 'wait') && (
        <div className="layer center dance-ready">
          <h1 className="title">Tancujeme s čertem!</h1>
          <p className="subtitle">Dělejte všechno, co čert. Začneme pomalu…</p>
          <div style={{ flex: 1 }} />
          <div className="dance-ready-btn">
            <button className="big-btn small" onClick={start} disabled={phase === 'wait'}>
              {phase === 'wait' ? 'Ladíme…' : 'Tancovat'}
            </button>
          </div>
        </div>
      )}

      {dancing && (
        <div className="progress">
          <i style={{ clipPath: `inset(0 ${100 - pct * 0.86 - 7}% 0 0)` }} />
          <b style={{ left: `${7 + pct * 0.86}%` }}>
            <img src="/img/ui/star.webp" alt="" />
          </b>
        </div>
      )}

      {phase === 'done' && (
        <>
          <div className="top-banner center">
            <h1 className="title done-badge">Výborně!</h1>
            <p className="subtitle">Čert je celý udýchaný.</p>
          </div>
          <button className="big-btn next-btn" onClick={onDone}>
            Dál
          </button>
        </>
      )}
    </div>
  )
}
