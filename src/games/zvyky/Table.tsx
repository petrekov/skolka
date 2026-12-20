import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { tableSong } from '../../audio/places'
import type { StationProps } from '../../components/GameShell'
import { preload, shuffle } from './cover'
import './zvyky.css'

// Co patří na sváteční stůl? Na Štědrý den se prostírá i pro nečekaného hosta.
// Uprostřed je místo pro hosta, dole vždy přijedou tři věci – jedna na stůl patří,
// dvě jsou legrační (bota, kartáček na zuby, gumová kachnička…). Celá třída radí, kterou
// vybrat. Správná věc přeletí na své místo, legrační dostane vtipnou odpověď.
// Na konci někdo zaklepe – a do dveří nakoukne zmrzlé koťátko. Jen klepnutí, žádné tahání.

const IMG = '/img/zvyky/stul'
const FUN = '/img/zvyky/stul/legrace'

/** Rozměry obrázků (kvůli poměru stran). */
const DIM: Record<string, [number, number]> = {
  talir: [336, 337],
  vidlicka: [69, 356],
  nuz: [61, 359],
  lzice: [111, 359],
  sklenice: [253, 263],
  salat: [264, 239],
  kapr: [346, 224],
  oplatka: [297, 296],
  bota: [265, 299],
  kbelik: [251, 259],
  kartacek: [234, 292],
  pastelka: [234, 284],
  kladivko: [251, 294],
  mrkev: [273, 307],
  lopatka: [265, 292],
  houbicka: [290, 232],
  palcak: [242, 303],
  kaktus: [206, 303],
  micek: [272, 270],
  klubicko: [282, 269],
  kachnicka: [251, 266],
  ponozka: [235, 295],
  medvidek: [284, 310],
  kostky: [282, 271],
}

/** Legrační věci a co na ně řekneme. */
const SILLY: Record<string, string> = {
  bota: 'Bota? Tu má host na noze, ne na stole!',
  kbelik: 'Kbelíček patří na pískoviště!',
  kartacek: 'Kartáčkem si čistíme zuby, ne jíme!',
  pastelka: 'Pastelkou se kreslí!',
  kladivko: 'Kladívko? To by byla hlučná večeře!',
  mrkev: 'Mrkev je nos pro sněhuláka!',
  lopatka: 'Lopatkou se kope v písku!',
  houbicka: 'Houbičkou se myje nádobí!',
  palcak: 'Palčák zahřeje ruce, ale pití se do něj nenalije!',
  kaktus: 'Au! Kaktus by píchal!',
  micek: 'Míček patří na hřiště!',
  klubicko: 'S klubíčkem si hraje kočička!',
  kachnicka: 'Kachnička plave ve vaně!',
  ponozka: 'Ponožka? Ta patří na nohu!',
  medvidek: 'Medvídek se jíst nebude, ten jde spát!',
  kostky: 'Kostky jsou na stavění!',
}

/**
 * Kola. x, y = poloha na stole vůči středu talíře v jednotkách U (≈ průměr talíře),
 * size = delší strana v U.
 */
type Round = { id: string; ask: string; name: string; silly: [string, string]; x: number; y: number; size: number; rot?: number }
const ROUNDS: Round[] = [
  { id: 'talir', ask: 'Na co hostovi nandáme jídlo?', name: 'Talíř!', silly: ['bota', 'kbelik'], x: 0, y: 0, size: 1 },
  { id: 'vidlicka', ask: 'Čím bude host jíst?', name: 'Vidlička – ta patří vlevo.', silly: ['kartacek', 'pastelka'], x: -0.68, y: 0, size: 0.95 },
  { id: 'nuz', ask: 'A čím si jídlo nakrájí?', name: 'Nůž – ten patří vpravo.', silly: ['kladivko', 'mrkev'], x: 0.66, y: 0, size: 0.95 },
  { id: 'lzice', ask: 'Čím bude jíst rybí polévku?', name: 'Lžíce!', silly: ['lopatka', 'houbicka'], x: 0.9, y: 0, size: 0.95 },
  { id: 'sklenice', ask: 'Z čeho se host napije?', name: 'Ze skleničky!', silly: ['palcak', 'kaktus'], x: 0.92, y: -0.72, size: 0.5 },
  { id: 'oplatka', ask: 'Čím začíná štědrovečerní večeře?', name: 'Oplatkou s medem!', silly: ['micek', 'klubicko'], x: -0.64, y: -0.72, size: 0.42 },
  { id: 'kapr', ask: 'Co si host dá k večeři?', name: 'Kapra!', silly: ['kachnicka', 'ponozka'], x: -0.16, y: -0.1, size: 0.44, rot: -10 },
  { id: 'salat', ask: 'A co si dá ke kaprovi?', name: 'Bramborový salát!', silly: ['medvidek', 'kostky'], x: 0.14, y: 0.12, size: 0.45 },
]

type Phase = 'ready' | 'play' | 'guest' | 'done'

const srcOf = (id: string) => (id in SILLY ? `${FUN}/${id}.webp` : `${IMG}/${id}.webp`)

/** Rozměr obrázku tak, aby delší strana měla `long` px. */
function boxOf(id: string, long: number) {
  const [w, h] = DIM[id] ?? [1, 1]
  const k = long / Math.max(w, h)
  return { w: w * k, h: h * k }
}

/** Prvek, který se vykreslí rovnou na cílovém místě, ale přiletí z `from` (jeden CSS přechod – levné). */
function FlyIn({ from, children, onLand }: { from: string; children: ReactNode; onLand?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.style.transition = 'none'
    el.style.transform = from
    void el.offsetWidth // vynutí výchozí polohu před přechodem
    el.style.transition = ''
    el.style.transform = 'none'
    const t = setTimeout(() => onLand?.(), 750)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={ref} className="z-fly">
      {children}
    </div>
  )
}

export default function Table({ onDone }: StationProps) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [round, setRound] = useState(0)
  /** Kolik věcí už leží na stole (zvýší se hned po správné volbě, kolo se přepne až po přeletu). */
  const [placed, setPlaced] = useState(0)
  const [wrong, setWrong] = useState<string[]>([])
  const [say, setSay] = useState<{ text: string; good: boolean } | null>(null)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const fromRef = useRef<Record<number, string>>({})
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  /** Pořadí tří možností v každém kole (správná je pokaždé jinde). */
  const order = useMemo(() => ROUNDS.map((r) => shuffle([r.id, ...r.silly])), [])

  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    preload([...ROUNDS.map((r) => srcOf(r.id)), ...Object.keys(SILLY).map(srcOf), `${IMG}/kotatko.webp`])
    setMusicVolume(0.4)
    music.play(tableSong)
    return () => {
      window.removeEventListener('resize', on)
      timers.current.forEach(clearTimeout)
      music.stop()
      setMusicVolume(0.55)
    }
  }, [])

  const U = Math.min(vp.h * 0.28, vp.w * 0.17)
  const cx = vp.w / 2
  const cy = vp.h * 0.47
  const choiceLong = Math.min(vp.h * 0.22, vp.w * 0.13)
  const choiceX = [0.24, 0.5, 0.76].map((f) => f * vp.w)
  const choiceY = vp.h * 0.8
  const cur = ROUNDS[round]
  const picked = placed > round // správná věc v tomto kole už letí na stůl

  const targetStyle = (r: Round): CSSProperties => {
    const b = boxOf(r.id, r.size * U)
    return { left: cx + r.x * U - b.w / 2, top: cy + r.y * U - b.h / 2, width: b.w, height: b.h, rotate: r.rot ? `${r.rot}deg` : undefined }
  }

  const pick = (id: string, i: number) => {
    if (phase !== 'play' || picked || wrong.includes(id)) return
    if (id !== cur.id) {
      sfx.boing()
      setWrong((w) => [...w, id])
      setSay({ text: SILLY[id], good: false })
      return
    }
    // správně: věc přeletí z možnosti na své místo na stole
    const t = boxOf(cur.id, cur.size * U)
    const fb = boxOf(cur.id, choiceLong)
    const dx = choiceX[i] - (cx + cur.x * U)
    const dy = choiceY - (cy + cur.y * U)
    fromRef.current[round] = `translate(${dx}px, ${dy}px) scale(${fb.w / t.w})`
    sfx.whoosh(0.3)
    setPlaced(round + 1)
    setSay({ text: cur.name, good: true })
    if (round + 1 < ROUNDS.length) {
      later(() => {
        setRound(round + 1)
        setWrong([])
        setSay(null)
      }, 1700)
    } else {
      // všechno prostřeno – někdo klepe na dveře
      later(() => {
        setPhase('guest')
        setSay(null)
        sfx.knock()
      }, 1600)
      later(() => sfx.knock(), 2600)
      later(() => {
        setPhase('done')
        sfx.meow()
      }, 3600)
      later(() => sfx.cheer(), 4600)
    }
  }

  return (
    <div className={'layer v-bg z-table' + (phase === 'done' ? ' z-table-done' : '')} style={{ backgroundImage: 'url(/img/zvyky/stul.webp)' }}>
      {/* jemná zář tam, kam patří další věc (bez obrysu – děti mají přijít samy na to, co to je) */}
      {phase === 'play' && !picked && (
        <div key={round} className="z-spot" style={targetStyle(cur)}>
          <span className="z-ghost-ring" style={{ width: U * 0.9, height: U * 0.9, margin: `${-U * 0.45}px 0 0 ${-U * 0.45}px` }} />
        </div>
      )}

      {/* co už je na stole */}
      {ROUNDS.slice(0, placed).map((r, i) => (
        <div key={r.id} className="z-placed" style={targetStyle(r)}>
          <FlyIn from={fromRef.current[i] ?? 'none'} onLand={() => sfx.pop(0.9 + i * 0.05)}>
            <img src={srcOf(r.id)} alt={r.name} draggable={false} />
          </FlyIn>
          <span className="z-land" />
        </div>
      ))}

      {/* tři možnosti */}
      {phase === 'play' &&
        order[round].map((id, i) => {
          if (picked && id === cur.id) return null // ta už letí na stůl
          const b = boxOf(id, choiceLong)
          const isWrong = wrong.includes(id)
          return (
            <button
              key={round + id}
              className={'z-choice' + (isWrong ? ' wrong' : '') + (picked ? ' gone' : '')}
              style={{ left: choiceX[i] - choiceLong * 0.6, top: choiceY - choiceLong * 0.6, width: choiceLong * 1.2, height: choiceLong * 1.2, animationDelay: `${i * 0.12}s` }}
              onClick={() => pick(id, i)}
              disabled={isWrong || picked}
            >
              <img src={srcOf(id)} alt="" draggable={false} style={{ width: b.w, height: b.h, animationDelay: `${-i * 0.8}s` }} />
            </button>
          )
        })}

      {/* host: koťátko nakoukne zpoza stolu */}
      {(phase === 'guest' || phase === 'done') && (
        <img className={'z-kitten' + (phase === 'done' ? ' in' : '')} src={`${IMG}/kotatko.webp`} alt="Koťátko" draggable={false} />
      )}

      <div className="top-banner center" style={{ gap: '1vmin' }}>
        {phase === 'ready' && (
          <>
            <h1 className="title v-title">Co patří na sváteční stůl?</h1>
            <p className="subtitle">Na Štědrý den prostíráme i pro nečekaného hosta. Pomozte mi vybrat, co mu dáme na stůl – ale pozor, někdo nám tam přimíchal legrační věci!</p>
          </>
        )}
        {phase === 'play' && (
          <>
            <h1 key={round} className="title v-title v-route z-small-title">
              {cur.ask}
            </h1>
            {say && (
              <p key={say.text} className={'subtitle z-say' + (say.good ? ' good' : '')}>
                {say.text}
              </p>
            )}
          </>
        )}
        {phase === 'guest' && <h1 className="title v-title z-small-title">Ťuk, ťuk! Kdopak to přišel?</h1>}
        {phase === 'done' && (
          <>
            <h1 className="title v-title done-badge">Zmrzlé koťátko!</h1>
            <p className="subtitle">Dobře, že jsme prostřeli pro nečekaného hosta. Pojď se ohřát, koťátko!</p>
          </>
        )}
      </div>

      {phase === 'ready' && (
        <div className="layer center" style={{ pointerEvents: 'none' }}>
          <button className="big-btn green" style={{ pointerEvents: 'auto' }} onClick={() => setPhase('play')}>
            Prostírat!
          </button>
        </div>
      )}
      {phase === 'done' && (
        <button className="big-btn green next-btn" onClick={onDone}>
          Dál
        </button>
      )}
    </div>
  )
}
