import { useEffect } from 'react'
import { music, setMusicVolume, sfx, type Song } from '../../audio/engine'
import { xmasAmbient } from '../../audio/songs'
import Snow from '../../components/Snow'
import type { StationProps } from '../../components/GameShell'
import { useVoice } from './useVoice'
import './vanoce.css'

type Props = StationProps & {
  /** řádky dopisu; "# " = pozdrav (nadpis) */
  lines: string[]
  sign: string
  /** postava vlevo */
  img: string
  /** pozadí (url obrázku) */
  bg: string
  button: string
  /** hudba: soubor /audio/<key>.mp3, jinak záložní syntetická píseň */
  musicKey?: string
  /** zesílení nahrávky hudby (nahrávky mají různou hlasitost) */
  musicGain?: number
  song?: Song
  /** nahraný hlas postavy: /audio/hlas/<voice>.mp3 (když existuje) */
  voice?: string
  snow?: boolean
}

/** Zpráva od postavy: obrázek postavy + pergamen s textem + tlačítko dál. */
export default function Message({ onDone, lines, sign, img, bg, button, musicKey, musicGain, song = xmasAmbient, voice, snow = true }: Props) {
  useEffect(() => {
    sfx.sparkle()
    setMusicVolume(0.3)
    music.play(song, musicKey ? { key: musicKey, gain: musicGain } : undefined)
    return () => {
      music.stop()
      setMusicVolume(0.55)
    }
  }, [musicKey, musicGain, song])
  useVoice(voice)

  return (
    <div className="layer center v-bg" style={{ backgroundImage: `url(${bg})` }}>
      {snow && <Snow count={120} opacity={0.85} />}
      <img className="v-char" src={img} alt="" draggable={false} />
      <div className="letter scroll v-scroll">
        {lines.map((raw, i) => (
          <p key={i} className={'letter-line' + (raw.startsWith('# ') ? ' hello' : '')} style={{ animationDelay: `${0.3 + i * 0.7}s` }}>
            {raw.replace(/^# /, '')}
          </p>
        ))}
        <p className="letter-line sign" style={{ animationDelay: `${0.3 + lines.length * 0.7}s` }}>
          — {sign}
        </p>
      </div>
      <button className="big-btn green next-btn" onClick={onDone}>
        {button}
      </button>
    </div>
  )
}
