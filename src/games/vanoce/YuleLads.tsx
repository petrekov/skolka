import { useEffect, useMemo, useState, type CSSProperties } from 'react'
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

/** Místa rozházená po svahu (bez mřížky): vzadu menší, vepředu větší, čepice v různých úhlech. */
function makeSpots(): Spot[] {
  const spots: Spot[] = []
  let tries = 0
  while (spots.length < SPOTS && tries++ < 4000) {
    const y = 0.42 + Math.random() * 0.5
    const depth = (y - 0.42) / 0.5 // 0 vzadu … 1 vepředu
    const x = 0.05 + Math.random() * 0.8 // vpravo je panel pro učitelku
    const minD = 0.07 + 0.07 * depth
    if (spots.some((p) => Math.hypot((p.x - x) * 1.6, p.y - y) < minD)) continue
    const lying = Math.random() < 0.25
    spots.push({
      id: spots.length,
      x,
      y,
      s: 0.62 + depth * 0.5,
      lad: null,
      tilt: (Math.random() < 0.5 ? -1 : 1) * (lying ? 45 + Math.random() * 25 : Math.random() * 30),
      dx: (Math.random() - 0.5) * 30,
      dy: Math.random() * 22, // jak hluboko je čepice zapadlá
      cover: COVERS[Math.floor(Math.random() * COVERS.length)],
      flip: Math.random() < 0.5,
    })
  }
  // náhodně vybraných 13 míst dostane skřítka
  const ids = spots.map((p) => p.id).sort(() => Math.random() - 0.5)
  LADS.forEach((_, i) => (spots[ids[i]].lad = i))
  return spots
}

export default function YuleLads(_: StationProps) {
  const spots = useMemo(makeSpots, [])
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const [fresh, setFresh] = useState<number | null>(null)
  const found = spots.filter((s) => s.lad !== null && open.has(s.id)).length
  const done = found === LADS.length

  useEffect(() => {
    setMusicVolume(0.5)
    music.play(xmasAmbient, { key: 'vila', gain: 3.5 }) // nahrávka je hodně tichá
    for (const l of LADS) new Image().src = `${DIR}/${l.key}.webp`
    for (const c of new Set(COVERS)) new Image().src = `${DIR}/${c}.webp`
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  useEffect(() => {
    if (done) setTimeout(() => sfx.tada(), 400)
  }, [done])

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
    <div className="layer v-bg v-lads" style={{ backgroundImage: 'url(/img/vanoce/island-svah.webp)' }}>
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
            aria-label="Čepice ve sněhu"
            onPointerDown={(e) => {
              e.preventDefault()
              pick(s)
            }}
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
    </div>
  )
}
