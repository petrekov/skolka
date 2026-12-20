import { useEffect, useMemo, useRef, useState } from 'react'
import { music, setMusicVolume, sfx, type Song } from '../../audio/engine'
import {
  desertSong,
  devilPolka,
  finalePolka,
  fireDrums,
  jungleSong,
  magicWaltz,
  mountainKing,
  seaSong,
  spaceSong,
  xmasAmbient,
} from '../../audio/songs'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle } from './cover'
import { getKids } from './kids'
import './zvyky.css'

// Házení střevíčkem: každé dítě klepne a „hodí“ střevíček přes rameno ke dveřím.
// Střevíček odletí a dopadne na nějakém kouzelném místě (20 míst, neopakují se).
// Každé místo má svůj hudební podkres a nahoře nápis „Skončil jsi …“.

const IMG = '/img/zvyky'

type Place = { id: string; where: string; song: Song; key?: string; gain?: number }
export const PLACES: Place[] = [
  { id: 'drak', where: 'v dračím hradě', song: mountainKing, key: 'grieg' },
  { id: 'dino', where: 'v zemi dinosaurů', song: fireDrums },
  { id: 'ufo', where: 'na ufonském talíři', song: spaceSong },
  { id: 'mesic', where: 'na Měsíci', song: spaceSong },
  { id: 'more', where: 'v podmořském království', song: seaSong },
  { id: 'pirati', where: 'na pirátské lodi', song: devilPolka },
  { id: 'pernik', where: 'u perníkové chaloupky', song: magicWaltz },
  { id: 'zamek', where: 'na pohádkovém zámku', song: magicWaltz, key: 'trepak' },
  { id: 'oblaka', where: 'v oblacích u andílků', song: xmasAmbient },
  { id: 'led', where: 'v ledovém paláci', song: xmasAmbient },
  { id: 'bonbon', where: 'v Bonbónové zemi', song: magicWaltz, key: 'vila' },
  { id: 'velryba', where: 'na hřbetě velryby', song: seaSong },
  { id: 'kouzelnik', where: 'v kouzelnické věži', song: magicWaltz, key: 'befana' },
  { id: 'pyramidy', where: 'u egyptských pyramid', song: desertSong },
  { id: 'turnaj', where: 'na rytířském turnaji', song: finalePolka, key: 'tanec' },
  { id: 'skritci', where: 've vesnici skřítků', song: magicWaltz },
  { id: 'sopka', where: 'na ohnivé sopce', song: fireDrums },
  { id: 'dzungle', where: 'v džungli u opiček', song: jungleSong },
  { id: 'jednorozci', where: 'na ostrově jednorožců', song: xmasAmbient, key: 'vila' },
  { id: 'roboti', where: 've městě robotů', song: spaceSong },
]

type Phase = 'ready' | 'turn' | 'throw' | 'flash' | 'land' | 'done'

/** Pořadí míst pro celou třídu: každé místo jednou, při víc než 20 dětech se zamíchá znovu. */
function order(n: number): Place[] {
  const out: Place[] = []
  while (out.length < n) out.push(...shuffle(PLACES))
  return out.slice(0, n)
}

const ROOM_MUSIC = () => music.play(xmasAmbient)

export default function Shoe({ onDone }: StationProps) {
  const [kids] = useState(getKids)
  const places = useMemo(() => order(kids), [kids])
  const [phase, setPhase] = useState<Phase>('ready')
  const [child, setChild] = useState(0)
  const timers = useRef<number[]>([])
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))
  const place = places[child]

  useEffect(() => {
    preload([`${IMG}/strevic.webp`, `${IMG}/strevic-pokoj.webp`])
    setMusicVolume(0.4)
    ROOM_MUSIC()
    return () => {
      timers.current.forEach(clearTimeout)
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  // obrázek dalšího místa se načte dopředu, ať se po dopadu objeví hned
  useEffect(() => {
    if (place) preload([`${IMG}/mista/${place.id}.webp`])
  }, [place])

  const throwShoe = () => {
    if (phase !== 'turn') return
    setPhase('throw')
    sfx.whoosh(1)
    later(1100, () => {
      setPhase('flash')
      sfx.sparkle()
      music.stop()
    })
    later(1600, () => {
      setPhase('land')
      sfx.whoosh(0.6)
      later(650, () => {
        sfx.thud()
        sfx.sparkle()
      })
      later(900, () => {
        setMusicVolume(0.5)
        music.play(place.song, { key: place.key, gain: place.gain })
      })
    })
  }

  const next = () => {
    sfx.pop(1)
    if (child + 1 >= kids) {
      setPhase('done')
      music.play(finalePolka)
      setMusicVolume(0.45)
      sfx.cheer()
      return
    }
    setChild(child + 1)
    setPhase('turn')
    setMusicVolume(0.4)
    ROOM_MUSIC()
  }

  const inRoom = phase === 'ready' || phase === 'turn' || phase === 'throw' || phase === 'done'
  const bg = inRoom || !place ? `${IMG}/strevic-pokoj.webp` : `${IMG}/mista/${place.id}.webp`

  return (
    <div className="layer v-bg z-shoe-game" style={{ backgroundImage: `url(${bg})` }}>
      {(phase === 'turn' || phase === 'throw') && (
        <button key={child} className={'z-shoe-throw' + (phase === 'throw' ? ' fly' : '')} onClick={throwShoe} aria-label="Hodit střevíček">
          <img src={`${IMG}/strevic.webp`} alt="" draggable={false} />
        </button>
      )}

      {phase === 'land' && (
        <div key={child} className="z-shoe-land">
          <span className="z-dust" />
          <img src={`${IMG}/strevic.webp`} alt="" draggable={false} />
        </div>
      )}

      <div className={'z-flash' + (phase === 'flash' ? ' on' : '')} />

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Házení střevíčkem</h1>
            <p className="subtitle">Postav se zády ke dveřím a hoď střevíček přes rameno. Kam asi doletí?</p>
          </>
        )}
        {phase === 'turn' && (
          <>
            <h1 key={child} className="title v-title v-route">Hoď střevíček!</h1>
            <p className="subtitle">
              Na řadě je {child + 1}. dítě z {kids} – klepni na střevíček
            </p>
          </>
        )}
        {phase === 'land' && place && (
          <h1 key={child} className="title v-title z-where">
            Skončil jsi {place.where}!
          </h1>
        )}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Všechny střevíčky doletěly!</h1>
            <p className="subtitle">Tolik kouzelných míst – a zase jsme všichni doma.</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button
            className="big-btn green"
            style={{ pointerEvents: 'auto', marginTop: '30vh' }}
            onClick={() => {
              sfx.pop(1)
              setPhase('turn')
            }}
          >
            Začít
          </button>
        </div>
      )}
      {phase === 'turn' && (
        <button className="big-btn green z-throw-btn" onClick={throwShoe}>
          Hoď!
        </button>
      )}
      {phase === 'land' && (
        <button className="big-btn green next-btn z-late" onClick={next}>
          {child + 1 >= kids ? 'Hotovo' : 'Další dítě'}
        </button>
      )}
      {phase === 'done' && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
