import { storySong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { IMG, KINGS, Riders, useStation } from './common'
import Tale, { type Page } from './Tale'

// Úvod: kdo jsou Tři králové, za kým putují a proč.

const PAGES: Page[] = [
  {
    bg: `${IMG}/bg-nebe.webp`,
    title: 'Nová hvězda',
    text: 'Kdysi dávno se na nebi rozzářila nová hvězda. Byla větší a jasnější než všechny ostatní a měla dlouhý zlatý ohon. Co asi znamenala?',
    art: <img className="k-t-star" src={`${IMG}/veci/hvezda.webp`} alt="Hvězda" draggable={false} />,
    voice: 'kralove-pribeh-1',
  },
  {
    bg: `${IMG}/bg-tabor.webp`,
    title: 'Tři moudří králové',
    text: 'Všimli si jí tři moudří muži z dalekých zemí: Kašpar, Melichar a Baltazar. Věděli, že taková hvězda svítí jen tehdy, když se narodí někdo moc vzácný. Nový král!',
    art: (
      <div className="k-t-kings">
        {KINGS.map((k) => (
          <img key={k.id} src={`${IMG}/${k.id}.webp`} alt={k.name} draggable={false} />
        ))}
      </div>
    ),
    voice: 'kralove-pribeh-2',
  },
  {
    bg: `${IMG}/bg-betlem.webp`,
    title: 'Miminko v jesličkách',
    text: 'Ten nový král neměl palác ani korunu. Bylo to miminko, malý Ježíšek. Narodil se v Betlémě v obyčejném chlévě a spinkal v jesličkách na seně.',
    voice: 'kralove-pribeh-3',
  },
  {
    bg: `${IMG}/bg-nebe.webp`,
    title: 'Cesta za hvězdou',
    text: 'Králové se mu chtěli poklonit a přinést mu dary. Jenže nevěděli, kde ho najdou. A tak osedlali velbloudy a vydali se za hvězdou. Cesta byla dlouhá a v noci si ustlali ve stanech. Půjdete jim pomoct?',
    art: (
      <>
        <img className="k-t-star far" src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} />
        <div className="k-t-riders">
          <Riders walking />
        </div>
      </>
    ),
    voice: 'kralove-pribeh-4',
  },
]

export default function Intro({ onDone }: StationProps) {
  useStation(storySong, 0.3, [`${IMG}/bg-nebe.webp`, `${IMG}/bg-tabor.webp`, `${IMG}/bg-betlem.webp`])
  return <Tale pages={PAGES} last="Jdeme" onEnd={onDone} />
}
