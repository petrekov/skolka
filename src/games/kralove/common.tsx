import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { music, setMusicVolume, type Song } from '../../audio/engine'
import { preload } from '../zvyky/cover'

export const IMG = '/img/kralove'
/** Rozměr všech pozadí. */
export const BG_W = 1672
export const BG_H = 941

export type King = { id: 'kaspar' | 'melichar' | 'baltazar'; name: string; from: string; gift: 'zlato' | 'kadidlo' | 'myrha'; color: string; tale: string }
export const KINGS: King[] = [
  { id: 'kaspar', name: 'Kašpar', from: 'z daleké Indie', gift: 'kadidlo', color: '#c8323a', tale: 'Kašpar přijel z daleké Indie a přivezl kadidlo. Jsou to voňavé kousky mízy ze stromu. V téhle zlaté nádobce se zapálí a voňavý kouř stoupá až k nebi. Kašpar ho dává Ježíškovi, protože ví, že tohle miminko přišlo z nebe. Řekněte to všichni: ka-di-dlo!' },
  { id: 'melichar', name: 'Melichar', from: 'z daleké Persie', gift: 'zlato', color: '#3560c8', tale: 'Melichar přijel z daleké Persie a přivezl zlato. Je vzácné, těžké a krásně se leskne. Dávalo se jen těm největším králům. Melichar tím Ježíškovi říká: I když ležíš v chlévě na seně, pro mě jsi opravdový král. Řekněte to všichni: zla-to!' },
  { id: 'baltazar', name: 'Baltazar', from: 'z daleké Afriky', gift: 'myrha', color: '#1f8a4c', tale: 'Baltazar přijel z daleké Afriky a přivezl myrhu. Taky je ze stromu a dělala se z ní vonná mast, která hojila rány a mírnila bolest. Baltazar tím Ježíškovi říká: Když bude lidi něco bolet, ty jim pomůžeš. Řekněte to všichni: myr-ha!' },
]

/** Hudba stanice, předem načtené obrázky a časovače, které se při odchodu samy zruší. */
export function useStation(song: Song, volume: number, urls: string[]) {
  const timers = useRef<number[]>([])
  useEffect(() => {
    preload(urls)
    setMusicVolume(volume)
    music.play(song)
    return () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
      music.stop()
      setMusicVolume(0.55)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
}

/** Nadpis a podnadpis nahoře (nebo dole, když nahoře překáží). */
export function Banner({ title, sub, id, bottom, small }: { title: ReactNode; sub?: ReactNode; id?: string | number; bottom?: boolean; small?: boolean }) {
  return (
    <div className={'top-banner center k-banner' + (bottom ? ' bottom' : '')}>
      <h1 key={id} className={'title v-title v-route' + (small ? ' z-small-title' : '')}>
        {title}
      </h1>
      {sub && <p className="subtitle">{sub}</p>}
    </div>
  )
}

export function StartButton({ label = 'Začít', top = '26vh', onClick }: { label?: string; top?: string; onClick: () => void }) {
  return (
    <div className="layer center k-start" style={{ pointerEvents: 'none' }}>
      <button className="big-btn green" style={{ pointerEvents: 'auto', marginTop: top }} onClick={onClick}>
        {label}
      </button>
    </div>
  )
}

export function NextButton({ onClick, label = 'Dál' }: { onClick: () => void; label?: string }) {
  return (
    <button className="big-btn green next-btn" onClick={onClick}>
      {label}
    </button>
  )
}

/** Tečky postupu dole. */
export function Dots({ n, at }: { n: number; at: number }) {
  // u hodně kol se tečky zmenší, aby se vešly vedle tlačítka
  const d = Math.min(2.4, 44 / n)
  return (
    <div className="v-route-dots" style={{ gap: `${d * 0.55}vmin` }}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={i === at ? 'on' : i < at ? 'done' : ''} style={{ width: `${d}vmin`, height: `${d}vmin` }} />
      ))}
    </div>
  )
}

/** Prvek se vykreslí rovnou v cíli a jednou animací přiletí z (dx, dy) – počítá to grafika, ne JS. */
export function FlyFrom({ dx, dy, scale = 1, ms = 650, className, style, children }: { dx: number; dy: number; scale?: number; ms?: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const a = ref.current!.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' })
    return () => a.cancel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  )
}

/** Tři králové na velbloudech (jdou doprava). */
export function Riders({ walking }: { walking: boolean }) {
  return (
    <div className={'k-riders' + (walking ? ' walk' : '')}>
      {KINGS.map((k, i) => (
        <img key={k.id} src={`${IMG}/jede-${k.id}.webp`} alt="" draggable={false} style={{ animationDelay: `${-i * 0.23}s` }} />
      ))}
    </div>
  )
}

/** Krátké zatřesení po dotyku. */
export function wobble(el: Element, deg = 5) {
  el.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${-deg}deg)` }, { transform: `rotate(${deg}deg)` }, { transform: `rotate(${-deg / 2}deg)` }, { transform: 'rotate(0)' }], { duration: 380, easing: 'ease-in-out' })
}
