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
const ROWS = [5, 6, 6, 7, 6] // od zadní řady dopředu
const DIR = '/img/vanoce/skritci'

type Spot = { id: number; x: number; y: number; s: number; lad: number | null; tilt: number }

function makeSpots(): Spot[] {
  const spots: Spot[] = []
  ROWS.forEach((n, r) => {
    const y = 0.46 + (r / (ROWS.length - 1)) * 0.42
    const s = 0.62 + (r / (ROWS.length - 1)) * 0.5 // perspektiva: vzadu menší
    for (let i = 0; i < n; i++) {
      const x = 0.07 + ((i + 0.5 + (r % 2 ? 0.25 : -0.25)) / n) * 0.8 + (Math.random() - 0.5) * 0.04
      spots.push({ id: spots.length, x, y: y + (Math.random() - 0.5) * 0.03, s, lad: null, tilt: (Math.random() - 0.5) * 24 })
    }
  })
  // náhodně vybraných 13 míst dostane skřítka
  const ids = spots.map((s) => s.id).sort(() => Math.random() - 0.5)
  LADS.forEach((_, i) => (spots[ids[i]].lad = i))
  return spots.slice(0, SPOTS)
}

export default function YuleLads(_: StationProps) {
  const spots = useMemo(makeSpots, [])
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const found = spots.filter((s) => s.lad !== null && open.has(s.id)).length
  const done = found === LADS.length

  useEffect(() => {
    setMusicVolume(0.35)
    music.play(xmasAmbient, { key: 'vila' })
    for (const l of LADS) new Image().src = `${DIR}/${l.key}.webp`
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
    if (s.lad !== null) sfx.sparkle()
    else sfx.pop(0.7)
  }

  return (
    <div className="layer v-bg v-lads" style={{ backgroundImage: 'url(/img/vanoce/island.webp)' }}>
      <Snow count={90} opacity={0.75} />
      {spots.map((s) => {
        const isOpen = open.has(s.id)
        const lad = s.lad !== null ? LADS[s.lad] : null
        const style: CSSProperties = {
          left: `${s.x * 100}%`,
          top: `${s.y * 100}%`,
          ['--s' as string]: s.s,
          ['--tilt' as string]: `${s.tilt}deg`,
          zIndex: Math.round(s.y * 100),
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
            <span className="v-snowlip" />
            {isOpen && !lad && (
              <span className="v-puff">
                {Array.from({ length: 6 }, (_, i) => (
                  <i key={i} style={{ ['--a' as string]: `${-160 + i * 28}deg` }} />
                ))}
              </span>
            )}
            {lad && isOpen && <span className="v-lad-name">{lad.name}</span>}
          </button>
        )
      })}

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
