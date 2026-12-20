import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ambience, music, setMusicVolume, sfx } from '../../audio/engine'
import { magicWaltz, xmasAmbient } from '../../audio/songs'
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

type Kind = { id: string; w: number; sink: number }
const KINDS: Kind[] = [
  { id: 'kamen', w: 0.14, sink: 0.2 },
  { id: 'klada', w: 0.17, sink: 0.3 },
  { id: 'kra', w: 0.17, sink: 0.35 },
  { id: 'vetev', w: 0.17, sink: 0.35 },
  { id: 'parez', w: 0.13, sink: 0.12 },
]

const COUNT = 12 // překážek
const FIRST = 5.5 // s – kdy dopluje první překážka k lodičce
const GAP = 4.6 // s mezi překážkami
const JUMP = 1.2 // s – jak dlouho trvá skok
const SPEED = 0.24 // šířek obrazovky za sekundu
const BOAT_X = 0.27 // poloha lodičky (podíl šířky)
const COUNTDOWN = [2.1, 1.4, 0.7] // s před odrazem: 3, 2, 1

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
  const boatW = vw * 0.15
  const boatH = boatW / 1.38
  const boatRef = useRef<HTMLDivElement>(null)
  const obRefs = useRef<(HTMLImageElement | null)[]>([])
  const course = useRef<Kind[]>([])
  if (!course.current.length) {
    const seq: Kind[] = []
    while (seq.length < COUNT) seq.push(...shuffle(KINDS))
    course.current = seq.slice(0, COUNT)
  }
  const geo = useRef({ vw, vh, waterY, boatW, boatH })
  geo.current = { vw, vh, waterY, boatW, boatH }

  useEffect(() => {
    preload([`${IMG}/lodka.webp`, ...KINDS.map((k) => `${IMG}/${k.id}.webp`)])
    setMusicVolume(0.3)
    music.play(xmasAmbient, { key: 'rano', gain: 0.7 })
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  // hlavní smyčka: jen přepisuje transform lodičky a překážek (žádné překreslení Reactu)
  useEffect(() => {
    if (phase !== 'sail') return
    const stopWater = ambience('water', 0.32)
    let raf = 0
    const t0 = performance.now()
    const fired = new Set<string>()
    let dropId = 0
    const once = (key: string, fn: () => void) => {
      if (fired.has(key)) return
      fired.add(key)
      fn()
    }
    const loop = (now: number) => {
      const t = (now - t0) / 1000
      const g = geo.current
      const bx = g.vw * BOAT_X
      let lift = 0
      let tilt = 0
      course.current.forEach((k, i) => {
        const arrive = FIRST + i * GAP
        const el = obRefs.current[i]
        if (el) {
          const x = bx + (arrive - t) * SPEED * g.vw
          const w = k.w * g.vw
          const vis = x > -w && x < g.vw + w
          el.style.visibility = vis ? 'visible' : 'hidden'
          if (vis) el.style.transform = `translate(${x - w / 2}px, 0)`
        }
        // odpočet a skok
        const start = arrive - JUMP / 2
        COUNTDOWN.forEach((d, j) => {
          if (t >= start - d) once(`c${i}-${j}`, () => { setCue({ n: i * 10 + j, label: String(3 - j) }); sfx.tick(1) })
        })
        if (t >= start) once(`hop${i}`, () => { setCue({ n: i * 10 + 9, label: 'HOP!' }); sfx.tick(1.5); sfx.whoosh(0.5) })
        if (t >= start && t <= start + JUMP) {
          const u = (t - start) / JUMP
          lift = 4 * u * (1 - u)
          tilt = u < 0.5 ? -14 * Math.sin(u * Math.PI) : 10 * Math.sin((u - 0.5) * Math.PI * 2) * 0.8
        }
        if (t >= start + JUMP) {
          once(`land${i}`, () => {
            setCue(null)
            setPassed(i + 1)
            sfx.splash(1)
            setShake((s) => s + 1)
            const id = ++dropId
            setSplashes((s) => [...s, { id, x: bx, y: g.waterY }])
            setTimeout(() => setSplashes((s) => s.filter((d) => d.id !== id)), 1000)
          })
        }
      })
      if (boatRef.current) boatRef.current.style.transform = `translate(0, ${-lift * g.vh * 0.25}px) rotate(${tilt}deg)`
      const end = FIRST + (COUNT - 1) * GAP + JUMP / 2 + 1.6
      if (t > end) {
        setPhase('arrive')
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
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
      music.play(magicWaltz, { key: 'trepak' })
      setMusicVolume(0.45)
      setTimeout(() => sfx.tada(), 600)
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
    top: waterY - boatH * 0.8,
    width: boatW,
    height: boatH,
    transform: `translateX(${boatLeft}px)`,
  }

  return (
    <div className={'layer v-bg z-river' + (shake ? (shake % 2 ? ' z-shake-a' : ' z-shake-b') : '')} style={{ backgroundImage: 'url(/img/zvyky/reka.webp)' }}>
      <div className="z-ripples" style={{ top: map(0, 0.63)[1] }} />

      {/* překážky */}
      {phase === 'sail' &&
        course.current.map((k, i) => (
          <img
            key={i}
            ref={(el) => {
              obRefs.current[i] = el
            }}
            className="z-obstacle"
            src={`${IMG}/${k.id}.webp`}
            alt=""
            draggable={false}
            style={{ width: k.w * vw, top: waterY, marginTop: 0, transform: `translate(${vw * 2}px,0)`, visibility: 'hidden', ['--sink' as string]: k.sink }}
          />
        ))}

      {/* lodička */}
      <div className={'z-boat-pos' + (phase === 'arrive' || phase === 'done' ? ' glide' : '')} style={boatStyle}>
        <div ref={boatRef} className="z-boat-jump">
          <div className={'z-boat' + (phase === 'done' ? ' lit' : '')}>
            <img src={`${IMG}/lodka.webp`} alt="Lodička" draggable={false} />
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
          {Array.from({ length: 12 }, (_, j) => (
            <span key={j} className="z-drop-x" style={{ ['--dx' as string]: `${(j - 5.5) * 1.3}vmin` }}>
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
