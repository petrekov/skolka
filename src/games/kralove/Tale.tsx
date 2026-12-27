import { useState, type ReactNode } from 'react'
import { useVoice } from '../vanoce/useVoice'
import { Dots, NextButton } from './common'

// Vyprávění: obrázek a pod ním text, který paní učitelka přečte nahlas.
// Namluvený hlas se dá přidat jako /audio/hlas/<voice>.mp3 (když chybí, nic se neděje).

export type Page = { bg: string; title: string; text: string; art?: ReactNode; voice?: string }

/** Pruh s textem k přečtení. */
export function TaleText({ children, top }: { children: ReactNode; top?: boolean }) {
  return <div className={'k-tale' + (top ? ' top' : '')}>{children}</div>
}

export default function Tale({ pages, onEnd, last = 'Dál' }: { pages: Page[]; onEnd: () => void; last?: string }) {
  const [i, setI] = useState(0)
  const p = pages[i]
  useVoice(p.voice)
  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${p.bg})` }}>
      <div key={i} className="k-tale-art">
        {p.art}
      </div>
      <TaleText key={'t' + i}>
        <h2>{p.title}</h2>
        <p>{p.text}</p>
      </TaleText>
      <Dots n={pages.length} at={i} />
      <NextButton label={i + 1 < pages.length ? 'Dál' : last} onClick={() => (i + 1 < pages.length ? setI(i + 1) : onEnd())} />
    </div>
  )
}
