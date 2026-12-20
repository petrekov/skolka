import { useEffect } from 'react'
import GameShell, { type Station, type StationProps } from '../../components/GameShell'
import { letterSong } from '../../audio/places'
import Message from '../vanoce/Message'
import { preload } from './cover'
import KidsCount from './KidsCount'
import Cookies from './Cookies'
import Boats from './Boats'
import Lead from './Lead'
import Table from './Table'
import Apples from './Apples'
import Shoe from './Shoe'
import Piglet from './Piglet'
import Carol from './Carol'

// Vánoční zvyky: česká lidová tradice jako hry pro celou třídu.
// Na začátku se zadá počet dětí, pak přijde dopis od Ježíška a jedna hra za druhou.

/** Úvodní dopis: minule děti poznávaly dárkonoše z jiných zemí, teď poznají naše zvyky. */
const JezisekLetter = ({ onDone }: StationProps) => (
  <Message
    onDone={onDone}
    img="/img/vanoce/jezisek.webp"
    bg="/img/vanoce/noc.webp"
    song={letterSong}
    voice="jezisek-zvyky" // nahrávka: public/audio/hlas/jezisek-zvyky.mp3 (dokud chybí, dopis je jen k přečtení)
    lines={[
      '# Ahoj, Chobotničky!',
      'Minule jste se mnou poznávali kamarády z dalekých zemí, kteří tam dětem nosí dárky. Moc jste jim pomohli!',
      'Dnes zůstaneme doma. Ukážu vám vánoční zvyky, které máme tady u nás.',
      'Schválně, kolik našich vánočních zvyků už znáte? Jsem moc zvědavý!',
      'Jdete do toho se mnou?',
    ]}
    sign="Ježíšek"
    button="Jdeme na to!"
  />
)

const STATIONS: Station[] = [
  { name: 'Kolik nás je', C: KidsCount },
  { name: 'Dopis od Ježíška', C: JezisekLetter },
  { name: 'Perníčky', C: Cookies },
  { name: 'Lodičky', C: Boats },
  { name: 'Olovo', C: Lead },
  { name: 'Prostírání', C: Table },
  { name: 'Jablíčko', C: Apples },
  { name: 'Střevíček', C: Shoe },
  { name: 'Prasátko', C: Piglet },
  { name: 'Koleda', C: Carol },
]

const BACKGROUNDS = ['strevic-pokoj', 'kuchyne', 'reka', 'olovo', 'stul', 'jablka-pozadi', 'prase-pozadi', 'betlem'].map((b) => `/img/zvyky/${b}.webp`)

export default function ZvykyGame() {
  // pozadí všech her se načtou hned na začátku (na slabé tabuli by se jinak objevovala pozdě)
  useEffect(() => preload(BACKGROUNDS), [])
  return <GameShell stations={STATIONS} theme="xmas" />
}
