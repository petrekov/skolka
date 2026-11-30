import { useEffect, useState } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { mountainKing } from '../../audio/songs'
import Snow from '../../components/Snow'
import type { StationProps } from './MikulasGame'
import './mikulas.css'

// Uvítací dopis od Lucifera pro třídu Chobotniček.
// {obrazek|slovo} – místo slova se ukáže obrázek /img/dopis/<obrazek>.webp, po dotyku i slovo.
// Obrázky vznikly rozstříháním archů v assets-src/ (viz scripts/slice-sheet.mjs).
// Řádek začínající "# " je nadpis, "## " je nadpis úkolu.
const PAGES: string[][] = [
  [
    '# Milé děti ze třídy {chobotnicka|Chobotniček}!',
    'Píše vám {lucifer|Lucifer}, vládce pekel.',
    'Stala se hrozná věc – utekli mi moji věrní {certici|čertíci}!',
    'Potřebuji, abyste je zastoupily vy. Ale nejdřív musíte ukázat, že na to máte.',
  ],
  [
    '## Úkol první',
    'Zjistěte, proč {cert|čert}, {andel|anděl} a {mikulas|Mikuláš} chodí po zemi.',
    '## Úkol druhý',
    'Rozfoukejte pravý čertovský {ohen|oheň}! Je tak horký, že by celá školka shořela – proto ho foukejte do mé kouzelné {tabule|tabule}.',
    'Další úkoly najdete v dopisech ve třídě.',
    '— Lucifer, vládce pekel',
  ],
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
  const [page, setPage] = useState(0)
  const [shown, setShown] = useState<Set<string>>(new Set())
  const [allWords, setAllWords] = useState(false)

  useEffect(() => {
    setMusicVolume(0.35)
    music.play(mountainKing, { key: 'grieg' })
    for (const l of PAGES.flat()) for (const p of parse(l, 0)) if ('pic' in p) new Image().src = `/img/dopis/${p.pic}.webp`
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

  const turn = (p: number) => {
    sfx.whoosh(0.4)
    setPage(p)
  }

  const last = page === PAGES.length - 1

  return (
    <div className="layer center hell-bg">
      <Snow count={60} opacity={0.9} color="#ffb04a" rise />
      <div key={page} className="letter scroll">
        {PAGES[page].map((raw, li) => {
          const kind = raw.startsWith('## ') ? 'quest' : raw.startsWith('# ') ? 'hello' : raw.startsWith('— ') ? 'sign' : ''
          const line = raw.replace(/^#+ /, '')
          return (
          <p key={li} className={'letter-line ' + kind} style={{ animationDelay: `${0.3 + li * 0.7}s` }}>
            {parse(line, page * 100 + li).map((p, i) =>
              'text' in p ? (
                <span key={i}>{p.text}</span>
              ) : (
                <button key={i} className="rebus" onClick={() => reveal(p.id)}>
                  <img className="rebus-img" src={`/img/dopis/${p.pic}.webp`} alt={p.word} draggable={false} />
                  <span className={'rebus-word' + (allWords || shown.has(p.id) ? ' on' : '')}>{p.word}</span>
                </button>
              ),
            )}
          </p>
          )
        })}
        <div className="letter-foot">
          {page > 0 && (
            <button className="words-toggle" onClick={() => turn(page - 1)}>
              ◀ zpět
            </button>
          )}
          <span className="page-no">
            {page + 1} / {PAGES.length}
          </span>
          <button className="words-toggle" onClick={() => setAllWords((v) => !v)} title="Ukázat všechna slova">
            {allWords ? 'Skrýt slova' : 'Ukázat slova'}
          </button>
        </div>
      </div>
      <img className="peek-lucifer" src="/img/ui/lucifer.webp" alt="Lucifer" draggable={false} />
      <button className="big-btn next-btn" onClick={() => (last ? onDone() : turn(page + 1))}>
        {last ? 'Jdeme na to! ▶' : 'Další stránka ▶'}
      </button>
    </div>
  )
}
