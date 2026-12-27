import { useEffect } from 'react'
import GameShell, { type Station, type StationProps } from '../../components/GameShell'
import { preload } from '../zvyky/cover'
import KidsCount from '../zvyky/KidsCount'
import '../zvyky/zvyky.css'
import './kralove.css'
import { IMG } from './common'
import Wake from './Wake'
import Seek from './Seek'
import Camels from './Camels'
import Cross from './Cross'
import Gifts from './Gifts'
import Crowns from './Crowns'
import Stable from './Stable'
import Chalk from './Chalk'
import Cake from './Cake'
import Carol from './Carol'

// Tři králové: cesta za hvězdou do Betléma a pak tradice doma (K+M+B, koláč, koleda).

const Count = ({ onDone }: StationProps) => <KidsCount onDone={onDone} title="Tři králové" bg={`${IMG}/bg-nebe.webp`} snow={false} />

const STATIONS: Station[] = [
  { name: 'Kolik nás je', C: Count },
  { name: 'Probuzení králů', C: Wake },
  { name: 'Hvězda', C: Seek },
  { name: 'Karavana', C: Camels },
  { name: 'Jinou cestou', C: Cross },
  { name: 'Dary', C: Gifts },
  { name: 'Koruny', C: Crowns },
  { name: 'Betlém', C: Stable },
  { name: 'K+M+B', C: Chalk },
  { name: 'Koláč', C: Cake },
  { name: 'Koleda', C: Carol },
]

const BACKGROUNDS = ['tabor', 'nebe', 'krizovatka', 'stan', 'betlem', 'dvere', 'vesnice'].map((b) => `${IMG}/bg-${b}.webp`)

export default function KraloveGame() {
  useEffect(() => preload(BACKGROUNDS), [])
  return <GameShell stations={STATIONS} theme="xmas" />
}
