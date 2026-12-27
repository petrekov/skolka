import { useState } from 'react'
import { inst, midiToFreq, audio, sfx, sfxOut } from '../../audio/engine'
import { ksfx, stableSong } from '../../audio/kralove'
import type { StationProps } from '../../components/GameShell'
import { useVoice } from '../vanoce/useVoice'
import { useCover } from '../zvyky/cover'
import { TaleText } from './Tale'
import { Banner, BG_H, BG_W, FlyFrom, IMG, KINGS, NextButton, useStation } from './common'

// Betlém: tichý vrchol cesty. Králové položí dary a ke každému je vyprávění: odkud král je,
// co nese a proč zrovna tohle. Pak ze tmy vykouknou zvířátka a nad chlévem se rozzáří hvězda.

const KING_AT = [
  { x: 0.1, y: 0.86 },
  { x: 0.225, y: 0.93 },
  { x: 0.35, y: 0.86 },
]
/** Kam přijde který dar (před jesličky) a jak je vysoký (px pozadí). */
const GIFT_AT: Record<string, { x: number; y: number; h: number }> = {
  kadidlo: { x: 0.535, y: 0.77, h: 135 },
  zlato: { x: 0.63, y: 0.8, h: 125 },
  myrha: { x: 0.725, y: 0.77, h: 120 },
}
const ANIMALS = [
  { id: 'osel', x: 0.475, y: 0.655, h: 215, snd: ksfx.donkey },
  { id: 'vul', x: 0.825, y: 0.72, h: 165, snd: ksfx.ox },
  { id: 'ovce', x: 0.485, y: 0.94, h: 175, snd: ksfx.sheep },
  { id: 'jehne', x: 0.61, y: 0.965, h: 110, snd: ksfx.lamb },
]

/** Tichý akord k položení daru. */
function chord(i: number) {
  const t = audio().currentTime
  const ch = [
    [65, 69, 72],
    [67, 70, 74],
    [69, 72, 77],
  ][i]
  ch.forEach((m, j) => inst.piano(sfxOut(), t + j * 0.12, midiToFreq(m), 2, 0.7))
}

export default function Stable({ onDone }: StationProps) {
  const [given, setGiven] = useState<string[]>([])
  const [telling, setTelling] = useState<number | null>(null) // který král právě vypráví
  const [came, setCame] = useState<string[]>([])
  const [step, setStep] = useState<'gifts' | 'animals' | 'star' | 'done'>('gifts')
  const { map, k, vw } = useCover(BG_W, BG_H)
  const later = useStation(stableSong, 0.4, [
    ...KINGS.flatMap((x) => [`${IMG}/${x.id}.webp`, `${IMG}/veci/${x.gift}.webp`]),
    ...ANIMALS.map((a) => `${IMG}/postavy/${a.id}.webp`),
    `${IMG}/veci/hvezda.webp`,
  ])

  const give = (i: number) => {
    const king = KINGS[i]
    if (telling !== null || step !== 'gifts' || given.includes(king.id)) return
    setTelling(i)
    const g = [...given, king.id]
    setGiven(g)
    chord(g.length - 1)
    later(1000, () => sfx.pop(0.7))
  }
  const told = () => {
    setTelling(null)
    if (given.length === 3) later(500, () => setStep('animals'))
  }
  useVoice(telling === null ? undefined : `kralove-dar-${KINGS[telling].id}`)
  const call = (i: number) => {
    const a = ANIMALS[i]
    if (came.includes(a.id)) return
    const c = [...came, a.id]
    setCame(c)
    a.snd()
    if (c.length === ANIMALS.length) {
      later(1900, () => {
        setStep('star')
        sfx.sparkle()
        chord(2)
      })
      later(6500, () => setStep('done'))
    }
  }

  const [starX, starY] = map(0.16, 0.17)

  return (
    <div className="layer v-bg k-bg" style={{ backgroundImage: `url(${IMG}/bg-betlem.webp)` }}>
      <div className={'k-night' + (step === 'star' || step === 'done' ? ' off' : '')} />
      <div className={'k-bstar' + (step === 'star' || step === 'done' ? ' on' : '')} style={{ left: starX, top: starY, width: 340 * k, height: 340 * k }}>
        <img src={`${IMG}/veci/hvezda.webp`} alt="" draggable={false} />
      </div>

      {ANIMALS.map((a, i) => {
        const [x, y] = map(a.x, a.y)
        if (came.includes(a.id)) return <img key={a.id} className="k-animal" src={`${IMG}/postavy/${a.id}.webp`} alt={a.id} draggable={false} style={{ left: x, top: y - a.h * k, height: a.h * k }} />
        if (step !== 'animals') return null
        return (
          <button key={a.id} className="k-glimmer" style={{ left: x, top: y - (a.h * k) / 2 }} onClick={() => call(i)} aria-label="Kdo je tam?">
            <i style={{ animationDelay: `${-i * 0.5}s` }} />
          </button>
        )
      })}

      {KINGS.map((king, i) => {
        const [x, y] = map(KING_AT[i].x, KING_AT[i].y)
        const h = 400 * k
        const has = given.includes(king.id)
        return (
          <FlyFrom key={king.id} dx={-vw * 0.5} dy={0} ms={1600 + (2 - i) * 350} className={'k-visitor' + (has ? ' bowed' : '') + (telling === i ? ' tells' : '')} style={{ left: x, top: y - h, height: h, zIndex: i === 1 ? 4 : 3 }}>
            <button onClick={() => give(i)} aria-label={king.name}>
              <img src={`${IMG}/${king.id}.webp`} alt={king.name} draggable={false} />
              {!has && <img className="held" src={`${IMG}/veci/${king.gift}.webp`} alt="" draggable={false} />}
            </button>
          </FlyFrom>
        )
      })}
      {given.map((id) => {
        const i = KINGS.findIndex((x) => x.id === id)
        const g = GIFT_AT[KINGS[i].gift]
        const [x, y] = map(g.x, g.y)
        const [kx, ky] = map(KING_AT[i].x, KING_AT[i].y)
        return (
          <FlyFrom key={id} dx={kx - x} dy={ky - 150 * k - y} ms={1000} className="k-laid" style={{ left: x, top: y - g.h * k, height: g.h * k }}>
            <img src={`${IMG}/veci/${KINGS[i].gift}.webp`} alt="" draggable={false} />
          </FlyFrom>
        )
      })}

      {step === 'gifts' && given.length === 0 && <Banner id="b" title="Jsme v Betlémě!" sub="Ťukněte na krále, ať položí svůj dar." />}
      {step === 'gifts' && given.length > 0 && telling === null && <Banner id={'g' + given.length} small title={given.length < 3 ? 'A kdo další?' : 'Děkujeme, králové!'} />}
      {telling !== null && (
        <>
          <TaleText key={telling} top>
            <span className="k-tale-gift" style={{ borderColor: KINGS[telling].color }}>
              <img src={`${IMG}/veci/${KINGS[telling].gift}.webp`} alt="" draggable={false} />
            </span>
            <div>
              <h2 style={{ color: KINGS[telling].color }}>{KINGS[telling].name}</h2>
              <p>{KINGS[telling].tale}</p>
            </div>
          </TaleText>
          <NextButton onClick={told} />
        </>
      )}
      {step === 'animals' && <Banner id="a" small title="Někdo se tam schovává…" sub="Ťukněte na světýlka!" />}
      {step === 'star' && <Banner id="s" small title="Pššt… miminko usíná." />}
      {step === 'done' && <Banner id="d" title="Pššt…" sub="Zkusíme být chviličku úplně potichu?" />}
      {step === 'done' && <NextButton onClick={onDone} />}
    </div>
  )
}
