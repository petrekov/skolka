import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { music, setMusicVolume, sfx } from '../../audio/engine'
import { CAROL_LINES, carolLineAt, carolSong, ksfx, playCarolLine, villageSong } from '../../audio/kralove'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import { useCover } from '../zvyky/cover'
import { Banner, BG_H, BG_W, IMG, StartButton, useStation } from './common'

// Koleda: koledníci obejdou šest domků. Kde zazvoní, tam se rozsvítí a zazní kousek koledy.
// Nakonec si všichni zazpívají celou. Hraje syntéza, nebo nahrávka /audio/tri-kralove.mp3.

/** Hranice domků v obrázku (px). */
const HOUSE = [0, 295, 573, 848, 1121, 1397, BG_W]
const H_TOP = 350
const H_BOTTOM = 716
const SNOW = [700, 850]

type Phase = 'walk' | 'ring' | 'all' | 'sing'

export default function Carol(_: StationProps) {
  const nav = useNavigate()
  const [phase, setPhase] = useState<Phase>('walk')
  const [lit, setLit] = useState<number[]>([])
  const [at, setAt] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [line, setLine] = useState(-1)
  const { map, k, vw } = useCover(BG_W, BG_H)
  const later = useStation(villageSong, 0.35, [`${IMG}/postavy/kolednici.webp`, ...[0, 1, 2, 3, 4, 5].map((i) => `${IMG}/domky/tma-${i}.webp`), `${IMG}/domky/snih.webp`])

  const ring = (i: number) => {
    if (phase !== 'walk' || lit.includes(i)) return
    setPhase('ring')
    setAt(i)
    const n = lit.length
    ksfx.steps(4)
    later(1100, () => ksfx.doorbell())
    later(1700, () => {
      setLit((l) => [...l, i])
      setPlaying(true)
      setMusicVolume(0.02)
      const ms = playCarolLine(n)
      later(ms, () => {
        setPlaying(false)
        setMusicVolume(0.35)
        setPhase(n + 1 < 6 ? 'walk' : 'all')
        if (n + 1 === 6) sfx.cheer()
      })
    })
  }

  const sing = () => {
    setPhase('sing')
    setMusicVolume(0.75)
    music.play(carolSong, { key: 'tri-kralove' })
  }
  // zvýraznění řádku, který se právě zpívá (u nahrávky se neví, tam svítí všechno)
  useEffect(() => {
    if (phase !== 'sing') return
    const iv = window.setInterval(() => {
      const p = music.position
      setLine(p === null || music.isFile ? -1 : carolLineAt(p))
    }, 120)
    return () => clearInterval(iv)
  }, [phase])

  const cw = 330 * k
  const houseX = (i: number) => map((HOUSE[i] + HOUSE[i + 1]) / 2 / BG_W, 0)[0]
  const x = at === null || phase === 'all' || phase === 'sing' ? vw * 0.5 : houseX(at)
  const [, groundY] = map(0, 0.985)
  const singing = playing || phase === 'sing'
  const verse = line < 0 ? 0 : Math.floor(line / 2)

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-vesnice.webp)` }}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const [x0, y0] = map(HOUSE[i] / BG_W, H_TOP / BG_H)
        const w = (HOUSE[i + 1] - HOUSE[i]) * k
        return (
          <button key={i} className={'k-house' + (lit.includes(i) ? ' lit' : '')} style={{ left: x0, top: y0, width: w + 1, height: (H_BOTTOM - H_TOP) * k, backgroundImage: `url(${IMG}/domky/tma-${i}.webp)` }} onClick={() => ring(i)} aria-label={`Domek ${i + 1}`} />
        )
      })}
      <img className="k-snowbank" src={`${IMG}/domky/snih.webp`} alt="" draggable={false} style={{ left: map(0, 0)[0], top: map(0, SNOW[0] / BG_H)[1], width: BG_W * k, height: (SNOW[1] - SNOW[0]) * k, opacity: 1 - lit.length / 6 }} />
      <Snow count={70} opacity={0.7} />

      <div className="k-singers" style={{ width: cw, top: groundY - cw * 1.066, transform: `translate3d(${Math.min(vw * 0.93 - cw, Math.max(0, x - cw / 2))}px, 0, 0)` }}>
        <img className={singing ? 'sing' : ''} src={`${IMG}/postavy/kolednici.webp`} alt="Koledníci" draggable={false} />
      </div>

      {phase === 'walk' && lit.length === 0 && <Banner title="Jdeme koledovat!" sub="Ve kterém domku zazvoníme? Ťukněte na něj." />}
      {phase === 'walk' && lit.length > 0 && <Banner id="n" small title="A kam půjdeme dál?" />}
      {phase === 'ring' && (playing ? <Banner id={'l' + lit.length} title={CAROL_LINES[lit.length - 1]} /> : <Banner id="r" small title="Cink, cink!" />)}
      {phase === 'all' && <Banner id="all" title="Celá vesnice svítí!" sub="Teď si koledu zazpíváme celou." />}
      {phase === 'sing' && (
        <div className="top-banner center k-lyrics">
          <h2 className="title v-title z-small-title">My tři králové</h2>
          {music.isFile
            ? CAROL_LINES.map((t) => (
                <p key={t} className="subtitle">
                  {t}
                </p>
              ))
            : [0, 1].map((j) => (
                <p key={verse * 2 + j} className={'subtitle k-line' + (line === verse * 2 + j ? ' on' : '')}>
                  {CAROL_LINES[verse * 2 + j]}
                </p>
              ))}
        </div>
      )}
      {phase === 'all' && <StartButton label="Zpívat" top="-42vh" onClick={sing} />}
      {phase === 'sing' && (
        <button className="big-btn green next-btn z-late" onClick={() => nav('/')}>
          Konec
        </button>
      )}
    </div>
  )
}
