import { useEffect, useState } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { mountainKing } from '../../audio/songs'
import Snow from '../../components/Snow'
import Cert from './Cert'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

// {obrázek|slovo} – místo slova se ukáže obrázek, po dotyku i slovo.
const LETTER = [
  'Milé děti!',
  'Jsem {🎅|Mikuláš} a nesu vám {🎁|dárky}.',
  'Ale zlobivý {😈|čert} mi v noci schoval {🧺|košík} s {🍬|bonbóny} a {🍎|jablíčky}!',
  'Vrátí ho, když s ním budete {💃|tancovat}, rozfoukáte {🔥|oheň}',
  'a uvaříte kouzelný {🧪|lektvar} v {🫕|kotlíku}.',
  'Zvládnete to? Pomůže vám {👼|anděl}.',
  'Váš {🎅|Mikuláš} {⭐|hvězdička}',
]

type Part = { text: string } | { pic: string; word: string; id: string }

function parse(line: string, li: number): Part[] {
  const out: Part[] = []
  const re = /\{([^|}]+)\|([^}]+)\}/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ text: line.slice(last, m.index) })
    out.push({ pic: m[1], word: m[2], id: `${li}-${m.index}` })
    last = m.index + m[0].length
  }
  if (last < line.length) out.push({ text: line.slice(last) })
  return out
}

export default function Letter({ onDone }: StationProps) {
  const [shown, setShown] = useState<Set<string>>(new Set())
  const [allWords, setAllWords] = useState(false)

  useEffect(() => {
    setMusicVolume(0.35)
    music.play(mountainKing, 'dopis')
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  const reveal = (id: string) => {
    sfx.pop(0.8 + Math.random() * 0.6)
    setShown((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  return (
    <div className="layer center">
      <Snow count={90} opacity={0.6} />
      <div className="moon" />
      <div className="letter">
        {LETTER.map((line, li) => (
          <p key={li} className={li === 0 ? 'letter-line hello' : 'letter-line'} style={{ animationDelay: `${0.4 + li * 0.9}s` }}>
            {parse(line, li).map((p, i) =>
              'text' in p ? (
                <span key={i}>{p.text}</span>
              ) : (
                <button key={i} className="rebus" onClick={() => reveal(p.id)}>
                  <span className="emoji">{p.pic}</span>
                  <span className={'rebus-word' + (allWords || shown.has(p.id) ? ' on' : '')}>{p.word}</span>
                </button>
              ),
            )}
          </p>
        ))}
        <button className="words-toggle" onClick={() => setAllWords((v) => !v)} title="Ukázat všechna slova">
          {allWords ? 'Skrýt slova' : 'Ukázat slova'}
        </button>
      </div>
      <div className="peek-cert">
        <Cert pose={{ rS: 150, rE: 40, head: -12, mouth: 'tongue' }} />
      </div>
      <button className="big-btn next-btn" style={{ animationDelay: '0s' }} onClick={onDone}>
        Jdeme na to! ▶
      </button>
    </div>
  )
}
