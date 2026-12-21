import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ambience, music, setMusicVolume, sfx } from '../../audio/engine'
import { riverSong } from '../../audio/places'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle, useCover } from './cover'
import './zvyky.css'

// Pouštění lodiček: ořechová skořápka se svíčkou pluje po řece a míjí překážky.
// Hra vždy předem odpočítá a ukáže „HOP!“ – děti vyskočí a lodička překážku přeskočí
// (skákání dětí se neověřuje). Po dopadu šplouchne voda a zatřese se obraz.
// Na konci lodička dopluje a rozsvítí se jí svíčka.

const IMG = '/img/zvyky/reka'
const BG_W = 1672
const BG_H = 941
const WATER_Y = 0.8 // hladina, na které lodička pluje (v obrázku pozadí)

// jen věci, které opravdu plavou (sink = podíl výšky pod hladinou; odrazy v reka/odraz/
// se předpočítávají: node scripts/reflect.mjs <obrázek> <odraz> <sink>)
type Kind = { id: string; w: number; sink: number }
export const KINDS: Kind[] = [
  { id: 'klada', w: 0.16, sink: 0.35 },
  { id: 'kra', w: 0.17, sink: 0.45 },
  { id: 'kachna', w: 0.13, sink: 0.25 },
  { id: 'sud', w: 0.12, sink: 0.4 },
  { id: 'bedna', w: 0.14, sink: 0.3 },
  { id: 'vetev', w: 0.17, sink: 0.3 },
]
export const BOAT_SINK = 0.24 // podíl výšky obrázku lodičky pod hladinou

const COUNT = 12 // překážek
const FIRST = 5 // s – kdy dopluje první překážka k lodičce
const GAP = 4 // s mezi překážkami
const JUMP = 1.1 // s – jak dlouho trvá skok
const SPEED = 0.27 // šířek obrazovky za sekundu
const BOAT_X = 0.27 // poloha lodičky (podíl šířky)
const COUNTDOWN = [2.1, 1.4, 0.7] // s před odrazem: 3, 2, 1

// odlesky na vodě (pevně dané, ať se při překreslení nemění)
const GLINTS = Array.from({ length: 9 }, (_, i) => ({
  x: (i * 37) % 100,
  y: 8 + ((i * 53) % 88),
  w: 2.5 + ((i * 7) % 5),
  d: -((i * 0.37) % 1.6),
}))
const FAR = [
  { x: 14, y: 0.655, d: 0 },
  { x: 46, y: 0.665, d: -9 },
  { x: 78, y: 0.65, d: -17 },
  { x: 62, y: 0.675, d: -25 },
]

type Phase = 'ready' | 'sail' | 'arrive' | 'done'
type Drop = { id: number; x: number; y: number }

export default function Boats({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [cue, setCue] = useState<{ n: number; label: string } | null>(null)
  const [passed, setPassed] = useState(0)
  const [shake, setShake] = useState(0)
  const [splashes, setSplashes] = useState<Drop[]>([])
  const { vw, vh, map } = useCover(BG_W, BG_H)
  const waterY = map(0, WATER_Y)[1]
  const boatW = vw * 0.16
  const boatH = boatW / (720 / 530)
  const boatRef = useRef<HTMLDivElement>(null)
  const reflRef = useRef<HTMLImageElement>(null)
  const wakeRef = useRef<HTMLDivElement>(null)
  const fullRef = useRef<HTMLImageElement>(null)
  const obRefs = useRef<(HTMLDivElement | null)[]>([])
  const course = useRef<Kind[]>([])
  if (!course.current.length) {
    const seq: Kind[] = []
    while (seq.length < COUNT) seq.push(...shuffle(KINDS))
    course.current = seq.slice(0, COUNT)
  }
  const geo = useRef({ vw, vh, waterY, boatW, boatH })
  geo.current = { vw, vh, waterY, boatW, boatH }

  useEffect(() => {
    preload([`${IMG}/lodka2.webp`, `${IMG}/lodka2-voda.webp`, `${IMG}/odraz/lodka2.webp`, ...KINDS.flatMap((k) => [`${IMG}/${k.id}.webp`, `${IMG}/odraz/${k.id}.webp`])])
    setMusicVolume(0.3)
    music.play(riverSong)
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  // Plavba: všechno se naplánuje dopředu jako animace prohlížeče (Web Animations) – posun překážek
  // i skoky lodičky pak běží na grafické kartě a neseknou se, ani když má slabá tabule
  // zrovna plné ruce práce s JavaScriptem. Časovače řeší jen odpočet, zvuky a dopady.
  useEffect(() => {
    if (phase !== 'sail') return
    const stopWater = ambience('water', 0.32)
    const g = geo.current
    const bx = g.vw * BOAT_X
    const v = SPEED * g.vw
    const anims: Animation[] = []
    const tids: number[] = []
    const at = (sec: number, fn: () => void) => tids.push(window.setTimeout(fn, Math.max(0, sec * 1000)))
    const play = (el: Element | null, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      if (el) anims.push(el.animate(frames, opts))
    }

    // průběh jednoho skoku: výška (0–1) a náklon – nejdřív přídí nahoru, pak dolů
    const up = g.vh * 0.25
    const jb: Keyframe[] = []
    const jr: Keyframe[] = []
    const jf: Keyframe[] = []
    const jw: Keyframe[] = []
    for (let k = 0; k <= 12; k++) {
      const u = k / 12
      const lift = 4 * u * (1 - u)
      const tilt = u < 0.5 ? -14 * Math.sin(u * 2 * Math.PI) : 8 * Math.sin((u - 0.5) * 2 * Math.PI)
      jb.push({ transform: `translate(0, ${(-lift * up).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)` })
      // odraz jde při skoku dolů a bledne, brázda u lodičky zmizí, ve vzduchu je vidět celá skořápka
      jr.push({ transform: `translate(0, ${(lift * up).toFixed(1)}px) rotate(${(-tilt).toFixed(1)}deg)`, opacity: Math.max(0, 1 - lift * 1.6) })
      jf.push({ opacity: Math.min(1, lift * 5) })
      jw.push({ opacity: Math.max(0, 1 - lift * 5) })
    }

    course.current.forEach((k, i) => {
      const arrive = FIRST + i * GAP
      const w = k.w * g.vw
      // překážka vjede zprava a odjede vlevo stálou rychlostí; mimo obrazovku má display: none
      const tIn = arrive - (g.vw + w - bx) / v
      const tOut = arrive + (bx + w) / v
      const el = obRefs.current[i]
      play(el, [{ transform: `translate(${Math.round(g.vw + w / 2)}px, 0)` }, { transform: `translate(${Math.round(-w * 1.5)}px, 0)` }], {
        duration: (tOut - tIn) * 1000,
        delay: tIn * 1000,
        easing: 'linear',
        fill: 'both',
      })
      at(tIn - 0.05, () => el?.classList.add('on'))
      at(tOut + 0.05, () => el?.classList.remove('on'))

      // odpočet a skok
      const start = arrive - JUMP / 2
      COUNTDOWN.forEach((d, j) =>
        at(start - d, () => {
          setCue({ n: i * 10 + j, label: String(3 - j) })
          sfx.tick(1)
        }),
      )
      at(start, () => {
        setCue({ n: i * 10 + 9, label: 'HOP!' })
        sfx.tick(1.5)
        sfx.whoosh(0.5)
      })
      const jump: KeyframeAnimationOptions = { duration: JUMP * 1000, delay: start * 1000, easing: 'linear' }
      play(boatRef.current, jb, jump)
      play(reflRef.current, jr, jump)
      play(fullRef.current, jf, jump)
      play(wakeRef.current, jw, jump)
      at(start + JUMP, () => {
        setCue(null)
        setPassed(i + 1)
        sfx.splash(1)
        setShake((s) => s + 1)
        const id = i + 1
        setSplashes((s) => [...s, { id, x: bx, y: g.waterY }])
        tids.push(window.setTimeout(() => setSplashes((s) => s.filter((d) => d.id !== id)), 1000))
      })
    })
    at(FIRST + (COUNT - 1) * GAP + JUMP / 2 + 1.6, () => setPhase('arrive'))

    return () => {
      tids.forEach(clearTimeout)
      anims.forEach((an) => an.cancel())
      stopWater()
    }
  }, [phase])

  // doplutí: lodička dojede doprostřed a rozsvítí se svíčka
  useEffect(() => {
    if (phase !== 'arrive') return
    const stop = ambience('water', 0.2)
    const a = setTimeout(() => {
      sfx.sparkle()
      setPhase('done')
      setMusicVolume(0.4)
      setTimeout(() => sfx.cheer(), 600)
    }, 2800)
    return () => {
      clearTimeout(a)
      stop()
    }
  }, [phase])

  const start = () => {
    setPassed(0)
    setCue(null)
    sfx.splash(0.6)
    setPhase('sail')
  }

  const boatLeft = (phase === 'arrive' || phase === 'done' ? 0.5 : BOAT_X) * vw - boatW / 2
  const boatStyle: CSSProperties = {
    left: 0,
    top: waterY - boatH * (1 - BOAT_SINK),
    width: boatW,
    height: boatH,
    // v cíli se lodička trochu zvětší, ať je svíčka pořádně vidět
    transform: `translateX(${boatLeft}px)${phase === 'arrive' || phase === 'done' ? ' scale(1.45)' : ''}`,
    transformOrigin: `50% ${(1 - BOAT_SINK) * 100}%`,
  }

  return (
    <div className={'layer v-bg z-river' + (shake ? (shake % 2 ? ' z-shake-a' : ' z-shake-b') : '')} style={{ backgroundImage: 'url(/img/zvyky/reka.webp)' }}>
      <div className={'z-water' + (phase === 'sail' ? ' flow' : '')} style={{ top: map(0, 0.63)[1] }}>
        {GLINTS.map((g, i) => (
          <span key={i} style={{ left: g.x + '%', top: g.y + '%', width: g.w + 'vw', animationDelay: g.d + 's' }} />
        ))}
      </div>
      {/* světýlka dalších lodiček daleko na řece */}
      {FAR.map((f, i) => (
        <span key={i} className="z-far-boat" style={{ left: f.x + '%', top: map(0, f.y)[1], animationDelay: f.d + 's' }}>
          <i />
        </span>
      ))}

      {/* překážky */}
      {phase === 'sail' &&
        course.current.map((k, i) => (
          <div
            key={i}
            ref={(el) => {
              obRefs.current[i] = el
            }}
            className="z-obstacle"
            style={{ width: k.w * vw, top: waterY, ['--sink' as string]: k.sink }}
          >
            <img className="z-ob-refl" src={`${IMG}/odraz/${k.id}.webp`} alt="" draggable={false} style={{ animationDelay: `${-i * 0.7}s` }} />
            <img className="z-ob-img" src={`${IMG}/${k.id}.webp`} alt="" draggable={false} style={{ animationDelay: `${-i * 0.7}s` }} />
            <span className="z-foam" />
          </div>
        ))}

      {/* lodička */}
      <div className={'z-boat-pos' + (phase === 'arrive' || phase === 'done' ? ' glide' : '')} style={boatStyle}>
        <img ref={reflRef} className="z-boat-refl" src={`${IMG}/odraz/lodka2.webp`} alt="" draggable={false} style={{ top: boatH * (1 - BOAT_SINK) }} />
        <div ref={wakeRef} className="z-wake" style={{ top: boatH * (1 - BOAT_SINK) }}>
          <span />
          <span />
          <span />
          <span />
          <b />
        </div>
        <div ref={boatRef} className="z-boat-jump">
          <div className={'z-boat' + (phase === 'done' ? ' lit' : '')}>
            <img src={`${IMG}/lodka2-voda.webp`} alt="Lodička" draggable={false} />
            <img ref={fullRef} src={`${IMG}/lodka2.webp`} alt="" draggable={false} style={{ opacity: 0 }} />
            <span className="z-halo" />
            <span className="z-flame-wrap">
              <span className="z-flame" />
            </span>
          </div>
        </div>
      </div>

      {splashes.map((s) => (
        <div key={s.id} className="z-splash" style={{ left: s.x, top: s.y }}>
          <span className="z-ring" />
          {Array.from({ length: 8 }, (_, j) => (
            <span key={j} className="z-drop-x" style={{ ['--dx' as string]: `${(j - 3.5) * 2}vmin` }}>
              <i style={{ ['--h' as string]: `${8 + ((j * 7) % 5) * 3}vmin`, animationDelay: `${(j % 3) * 0.03}s` }} />
            </span>
          ))}
        </div>
      ))}

      {cue && (
        <div key={cue.n} className={'z-cue' + (cue.label === 'HOP!' ? ' hop' : '')} style={{ left: vw * 0.56, top: vh * 0.4 }}>
          {cue.label}
        </div>
      )}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Pouštění lodiček</h1>
            <p className="subtitle">Lodička popluje po řece. Když se ukáže HOP!, všichni vyskočíme – a lodička skočí s námi.</p>
          </>
        )}
        {phase === 'sail' && <h1 className="title v-title z-small-title">Skoky: {passed} z {COUNT}</h1>}
        {phase === 'arrive' && <h1 className="title v-title">Už jsme skoro u cíle…</h1>}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Lodička doplula!</h1>
            <p className="subtitle">Svíčka svítí – čeká vás dlouhá a šťastná cesta.</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto' }} onClick={start}>
            Vyplout!
          </button>
        </div>
      )}
      {phase === 'done' && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
