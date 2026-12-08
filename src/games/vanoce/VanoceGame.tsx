import { useEffect } from 'react'
import GameShell, { type Station, type StationProps } from '../../components/GameShell'
import { preloadVanoce } from './preload'
import { magicWaltz } from '../../audio/songs'
import Message from './Message'
import SnowForest from './SnowForest'
import BefanaFlight from './BefanaFlight'
import EarClean from './EarClean'
import TioRhythm from './TioRhythm'
import YuleLads from './YuleLads'
import Farewell from './Farewell'

// Vánoce kolem světa (pracovní název): Ježíšek přivede kamarády z jiných zemí,
// kteří také nosí dárky, a každý z nich má pro děti úkol.

const IMG = '/img/vanoce'

// Text Ježíškova vzkazu – zatím zástupný, učitelka ho nadiktuje (a nahraje se hlasem Ježíška).
const JezisekMsg = ({ onDone }: StationProps) => (
  <Message
    onDone={onDone}
    img={`${IMG}/jezisek.webp`}
    bg={`${IMG}/noc.webp`}
    musicKey="vila"
    voice="jezisek"
    lines={[
      '# Ahoj, Chobotničky!',
      'Jsem Ježíšek a mám pro vás vánoční úkoly.',
      'Dárky ale nenosím jen já. V jiných zemích je dětem nosí někdo jiný!',
      'Přivedl jsem proto kamarády z dalekých zemí. Každý z nich potřebuje vaši pomoc.',
      'Jako první vás pozdraví Děda Mráz až z Ruska.',
    ]}
    sign="Ježíšek"
    button="Pojďme!"
  />
)

const MorozMsg = ({ onDone }: StationProps) => (
  <Message
    onDone={onDone}
    img={`${IMG}/moroz.webp`}
    bg={`${IMG}/les.webp`}
    musicKey="vila"
    voice="moroz"
    snow={false}
    lines={[
      '# Zdravstvujtě, děti!',
      'Jsem Děda Mráz a v Rusku nosím dárky na Nový rok.',
      'U nás je v zimě spousta sněhu – a my ho potřebujeme!',
      'Jenže jsem ztratil svou kouzelnou hůlku mrazilku a v lese nenapadla ani vločka.',
      'Pomozte mi! Foukejte do tabule a přivějte do lesa sníh.',
    ]}
    sign="Děda Mráz"
    button="Foukat!"
  />
)

const BefanaMsg = ({ onDone }: StationProps) => (
  <Message
    onDone={onDone}
    img={`${IMG}/befana.webp`}
    bg={`${IMG}/italie.webp`}
    musicKey="befana"
    song={magicWaltz}
    voice="befana"
    snow={false}
    lines={[
      '# Ciao, bambini!',
      'Jsem Befana, hodná čarodějnice z Itálie.',
      'Přilétám na koštěti trošičku později než Ježíšek – až 6. ledna.',
      'Hodným dětem dávám dárky do punčoch.',
      'Proleťte se se mnou! Kreslete rukou ve vzduchu, kudy letím.',
    ]}
    sign="Befana"
    button="Letíme!"
  />
)

const JoulupukkiMsg = ({ onDone }: StationProps) => (
  <Message
    onDone={onDone}
    img={`${IMG}/joulupukki.webp`}
    bg={`${IMG}/korvatunturi.webp`}
    musicKey="rano"
    musicGain={0.4}
    voice="joulupukki"
    lines={[
      '# Hyvää joulua, děti!',
      'Jsem Joulupukki z Finska. Moje jméno znamená vánoční kozel.',
      'Pomáhají mi malí skřítci – říká se jim tonttu.',
      'Bydlím na hoře Korvatunturi. Vypadá jako obrovské ucho, a tak slyším přání všech dětí na světě.',
      'Jenže se stala nehoda: ucho je plné nepořádku a já nic neslyším. Pomozte mi ho vyčistit!',
    ]}
    sign="Joulupukki"
    button="Čistit!"
  />
)

const TioMsg = ({ onDone }: StationProps) => (
  <Message
    onDone={onDone}
    img={`${IMG}/tio.webp`}
    bg={`${IMG}/katalansko.webp`}
    voice="tio"
    snow={false}
    lines={[
      '# Bon Nadal, děti!',
      'Jsem Tió, kouzelné polínko z Katalánska ve Španělsku.',
      'Děti mě celý prosinec krmí a přikrývají dekou, abych nenastydl.',
      'O Vánocích na mě bubnují a zpívají – a já jim za to nadělím sladkosti a dárky!',
      'Zahrajte si se mnou: já zabubnuji a vy to po mně zatleskejte.',
    ]}
    sign="Tió"
    button="Hrajeme!"
  />
)

const LadsMsg = ({ onDone }: StationProps) => (
  <Message
    onDone={onDone}
    img={`${IMG}/skritci/skupina.webp`}
    bg={`${IMG}/island.webp`}
    musicKey="vila"
    voice="skritci"
    lines={[
      '# Gleðileg jól, děti!',
      'Jsme třináct vánočních skřítků z Islandu. Naše maminka je trollice Grýla.',
      'Od 12. prosince přichází každou noc jeden z nás a dává dětem dárky do bot na okně.',
      'Každý máme legrační jméno podle toho, co vyvádíme – třeba Prcek, Vařečkolízek nebo Bouchal.',
      'Schovali jsme se v závějích. Najdete nás? Pozor, některé čepice jsou prázdné!',
    ]}
    sign="13 skřítků"
    button="Hledat!"
  />
)

const STATIONS: Station[] = [
  { name: 'Ježíšek', C: JezisekMsg },
  { name: 'Děda Mráz', C: MorozMsg },
  { name: 'Sníh', C: SnowForest },
  { name: 'Befana', C: BefanaMsg },
  { name: 'Let', C: BefanaFlight },
  { name: 'Joulupukki', C: JoulupukkiMsg },
  { name: 'Ucho', C: EarClean },
  { name: 'Tió', C: TioMsg },
  { name: 'Rytmus', C: TioRhythm },
  { name: 'Island', C: LadsMsg },
  { name: 'Skřítci', C: YuleLads },
  { name: 'Konec', C: Farewell },
]

export default function VanoceGame() {
  useEffect(preloadVanoce, [])
  return <GameShell stations={STATIONS} theme="xmas" />
}
