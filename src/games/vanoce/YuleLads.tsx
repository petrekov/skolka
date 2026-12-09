import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { xmasAmbient } from '../../audio/songs'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import './vanoce.css'

// Islandští vánoční skřítci se schovali v závějích. Ze sněhu kouká 30 čepic,
// skřítek je ale jen pod 13 z nich – ostatní čepice jsou prázdné.

export const LADS = [
  { key: 'drevonozka', name: 'Dřevonožka', is: 'Stekkjastaur' },
  { key: 'penolizek', name: 'Pěnolízek', is: 'Giljagaur' },
  { key: 'prcek', name: 'Prcek', is: 'Stúfur' },
  { key: 'varecka', name: 'Vařečkolízek', is: 'Þvörusleikir' },
  { key: 'hrnec', name: 'Škrabhrnec', is: 'Pottaskefill' },
  { key: 'miska', name: 'Miskolízek', is: 'Askasleikir' },
  { key: 'bouchal', name: 'Bouchal', is: 'Hurðaskellir' },
  { key: 'mlsoun', name: 'Mlsoun', is: 'Skyrgámur' },
  { key: 'klobasnik', name: 'Klobásník', is: 'Bjúgnakrækir' },
  { key: 'koukal', name: 'Koukal', is: 'Gluggagægir' },
  { key: 'cmuchal', name: 'Čmuchal', is: 'Gáttaþefur' },
  { key: 'hacek', name: 'Masoháček', is: 'Ketkrókur' },
  { key: 'svickar', name: 'Svíčkař', is: 'Kertasníkir' },
]
const SPOTS = 30
const DIR = '/img/vanoce/skritci'
/** Čím je čepice zakrytá: závěje (nejčastěji), kameny a keříky – namalované ve stejném světle jako pozadí. */
export const COVERS = ['zavej-1', 'zavej-2', 'zavej-3', 'zavej-1', 'zavej-2', 'kamen-1', 'kamen-2', 'ker']

type Spot = { id: number; x: number; y: number; s: number; lad: number | null; tilt: number; dx: number; dy: number; cover: string; flip: boolean }

/** Poměr stran tabule, pro který se místa rozmisťují (velikost čepic je ve vmin = výška obrazovky). */
const ASPECT = 16 / 9
const sizeOf = (y: number) => 0.62 + ((y - 0.42) / 0.5) * 0.5

/**
 * Zakryje závěj místa `f` (vepředu) čepici místa `b` (vzadu)?
 * Hlídá se, aby z každé čepice byla vidět aspoň horní polovina.
 */
function hides(f: { x: number; y: number; s: number }, b: { x: number; y: number; s: number }) {
  const hf = 0.13 * f.s
  const hb = 0.13 * b.s
  const wf = hf / ASPECT
  const wb = hb / ASPECT
  const sideways = Math.abs(f.x - b.x) < 0.8 * wf + 0.45 * wb
  const below = b.y - 0.4 * hb > f.y - 0.8 * hf
  return sideways && below
}

/** Místa rozházená po svahu (bez mřížky): vzadu menší, vepředu větší, čepice v různých úhlech. */
function placeOnce(): Spot[] {
  const spots: Spot[] = []
  let tries = 0
  while (spots.length < SPOTS && tries++ < 6000) {
    const y = 0.42 + Math.random() * 0.5
    const x = 0.05 + Math.random() * 0.8 // vpravo je panel pro učitelku
    const p = { x, y, s: sizeOf(y) }
    if (spots.some((q) => (q.y >= y ? hides(q, p) : hides(p, q)))) continue
    const lying = Math.random() < 0.25
    spots.push({
      id: spots.length,
      x,
      y,
      s: p.s,
      lad: null,
      tilt: (Math.random() < 0.5 ? -1 : 1) * (lying ? 45 + Math.random() * 25 : Math.random() * 30),
      dx: (Math.random() - 0.5) * 20,
      dy: Math.random() * 18, // jak hluboko je čepice zapadlá
      cover: COVERS[Math.floor(Math.random() * COVERS.length)],
      flip: Math.random() < 0.5,
    })
  }
  return spots
}

function makeSpots(): Spot[] {
  let best: Spot[] = []
  for (let i = 0; i < 25 && best.length < SPOTS; i++) {
    const s = placeOnce()
    if (s.length > best.length) best = s
  }
  // náhodně vybraných 13 míst dostane skřítka
  const ids = best.map((p) => p.id).sort(() => Math.random() - 0.5)
  LADS.forEach((_, i) => (best[ids[i]].lad = i))
  return best
}

export default function YuleLads({ onDone }: StationProps) {
  const spots = useMemo(makeSpots, [])
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const [fresh, setFresh] = useState<number | null>(null)
  const spotEls = useRef<(HTMLButtonElement | null)[]>([])
  const decoded = useRef<HTMLImageElement[]>([])
  const found = spots.filter((s) => s.lad !== null && open.has(s.id)).length
  const done = found === LADS.length

  useEffect(() => {
    setMusicVolume(0.5)
    music.play(xmasAmbient, { key: 'vila', gain: 3.5 }) // nahrávka je hodně tichá
    // skřítky rozbalit (dekódovat) předem – na slabé tabuli by se jinak obrázek ukázal,
    // až když už animace vyskočení dávno skončila
    for (const src of [...LADS.map((l) => l.key), ...new Set(COVERS), 'cepice']) {
      const img = new Image()
      img.src = `${DIR}/${src}.webp`
      img.decode?.().catch(() => {})
      decoded.current.push(img)
    }
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  useEffect(() => {
    if (done) setTimeout(() => sfx.tada(), 400)
  }, [done])

  /**
   * Klepnutí kamkoli na svah otevře nejbližší ještě zavřenou čepici – nezáleží na tom,
   * co je zrovna navrchu (závěje, skřítci, jmenovky).
   */
  const onTap = (e: PointerEvent) => {
    let bestSpot: Spot | null = null
    let bestD = 0.85 // max. vzdálenost v násobcích velikosti čepice
    for (const s of spots) {
      if (open.has(s.id)) continue
      const el = spotEls.current[s.id]
      if (!el) continue
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width * (0.5 + s.dx / 100)
      const cy = r.top + r.height * (0.4 + s.dy / 100)
      const d = Math.hypot(e.clientX - cx, e.clientY - cy) / r.height
      if (d < bestD) {
        bestD = d
        bestSpot = s
      }
    }
    if (bestSpot) {
      e.preventDefault()
      pick(bestSpot)
    }
  }

  const pick = (s: Spot) => {
    if (open.has(s.id)) return
    setOpen((o) => new Set(o).add(s.id))
    if (s.lad !== null) {
      setFresh(s.id)
      sfx.sparkle()
    }
    else sfx.pop(0.7)
  }

  return (
    <div className="layer v-bg v-lads" style={{ backgroundImage: 'url(/img/vanoce/island-svah.webp)' }} onPointerDown={onTap}>
      <Snow count={90} opacity={0.75} />
      {spots.map((s) => {
        const isOpen = open.has(s.id)
        const lad = s.lad !== null ? LADS[s.lad] : null
        const style: CSSProperties = {
          left: `${s.x * 100}%`,
          top: `${s.y * 100}%`,
          ['--s' as string]: s.s,
          ['--tilt' as string]: `${s.tilt}deg`,
          ['--dx' as string]: `${s.dx}%`,
          ['--dy' as string]: `${s.dy}%`,
          // právě nalezený skřítek je navrchu, ať ho nic nezakryje
          zIndex: s.id === fresh ? 120 : Math.round(s.y * 100),
        }
        return (
          <button
            key={s.id}
            className={'v-spot' + (isOpen ? (lad ? ' found' : ' empty') : '')}
            style={style}
            ref={(el) => {
              spotEls.current[s.id] = el
            }}
            aria-label="Čepice ve sněhu"
            onClick={() => pick(s)}
          >
            <span className="v-spot-hole">
              {lad && isOpen ? (
                <img className="v-lad" src={`${DIR}/${lad.key}.webp`} alt={lad.name} draggable={false} />
              ) : (
                <img className="v-hat" src={`${DIR}/cepice.webp`} alt="" draggable={false} />
              )}
            </span>
            <img className={'v-cover-obj' + (s.flip ? ' flip' : '')} src={`${DIR}/${s.cover}.webp`} alt="" draggable={false} />
            {isOpen && !lad && (
              <span className="v-puff">
                {Array.from({ length: 6 }, (_, i) => (
                  <i key={i} style={{ ['--a' as string]: `${-160 + i * 28}deg` }} />
                ))}
              </span>
            )}
          </button>
        )
      })}

      {/* jmenovky ve vlastní vrstvě nad všemi čepicemi a závějemi */}
      <div className="v-names">
        {spots.map((s) =>
          s.lad !== null && open.has(s.id) ? (
            <span
              key={s.id}
              className={'v-lad-name' + (s.id === fresh ? ' fresh' : '')}
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, ['--s' as string]: s.s }}
            >
              {LADS[s.lad].name}
            </span>
          ) : null,
        )}
      </div>

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {!done ? (
          <>
            <h1 className="title v-title">Kde jsou skřítci?</h1>
            <p className="subtitle">
              Vytáhněte čepici ze sněhu. Nalezeno: {found} z {LADS.length}
            </p>
          </>
        ) : (
          <>
            <h1 className="title v-title done-badge">Všech 13 skřítků je tady!</h1>
            <p className="subtitle">Gleðileg jól – veselé Vánoce z Islandu!</p>
          </>
        )}
      </div>
      {done && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
