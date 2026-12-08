import GameShell, { type Station } from '../../components/GameShell'
import Letter from './Letter'
import Dance from './Dance'
import Fire from './Fire'
import Finale from './Finale'
import LuciferMessage from './LuciferMessage'

export type { StationProps } from '../../components/GameShell'

const STATIONS: Station[] = [
  { name: 'Dopis', C: Letter },
  { name: 'Oheň', C: Fire },
  { name: 'Zpráva', C: LuciferMessage },
  { name: 'Tanec', C: Dance },
  { name: 'Konec', C: Finale },
]

export default function MikulasGame() {
  return <GameShell stations={STATIONS} />
}
