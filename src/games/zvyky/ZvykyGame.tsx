import { useEffect } from 'react'
import GameShell, { type Station } from '../../components/GameShell'
import { preload } from './cover'
import KidsCount from './KidsCount'
import Cookies from './Cookies'
import Boats from './Boats'
import Lead from './Lead'
import Table from './Table'
import Shoe from './Shoe'
import Piglet from './Piglet'
import Carol from './Carol'

// Vánoční zvyky: česká lidová tradice jako hry pro celou třídu.
// Na začátku se zadá počet dětí, pak jedna hra za druhou.

const STATIONS: Station[] = [
  { name: 'Kolik nás je', C: KidsCount },
  { name: 'Perníčky', C: Cookies },
  { name: 'Lodičky', C: Boats },
  { name: 'Olovo', C: Lead },
  { name: 'Prostírání', C: Table },
  { name: 'Střevíček', C: Shoe },
  { name: 'Prasátko', C: Piglet },
  { name: 'Koleda', C: Carol },
]

const BACKGROUNDS = ['strevic-pokoj', 'kuchyne', 'reka', 'olovo', 'stul', 'prase-pozadi', 'betlem'].map((b) => `/img/zvyky/${b}.webp`)

export default function ZvykyGame() {
  // pozadí všech her se načtou hned na začátku (na slabé tabuli by se jinak objevovala pozdě)
  useEffect(() => preload(BACKGROUNDS), [])
  return <GameShell stations={STATIONS} theme="xmas" />
}
