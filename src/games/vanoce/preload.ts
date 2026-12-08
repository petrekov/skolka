import { JUNK } from './EarClean'
import { TREATS } from './TioRhythm'
import { COVERS, LADS } from './YuleLads'

const IMG = '/img/vanoce'

/** Všechny obrázky Vánoc – stáhnou se na pozadí hned po spuštění hry, ať je na každém stanovišti všechno hned vidět. */
const ALL = [
  ...['jezisek', 'moroz', 'moroz-radost', 'befana', 'befana-let', 'joulupukki', 'tio', 'kos'].map((n) => `${IMG}/${n}.webp`),
  ...['noc', 'les', 'les-snih-1', 'les-snih-2', 'les-snih', 'italie', 'korvatunturi', 'katalansko', 'island', 'island-svah', 'rozlouceni'].map((n) => `${IMG}/${n}.webp`),
  ...JUNK.map((n) => `${IMG}/nepor/${n}.webp`),
  ...[...TREATS, 'ruce'].map((n) => `${IMG}/pamlsky/${n}.webp`),
  ...[...LADS.map((l) => l.key), ...new Set(COVERS), 'cepice', 'skupina'].map((n) => `${IMG}/skritci/${n}.webp`),
]

let started = false
const keep: HTMLImageElement[] = []

export function preloadVanoce() {
  if (started) return
  started = true
  let i = 0
  // po třech najednou, ať to nebrzdí to, co se právě zobrazuje
  const next = () => {
    if (i >= ALL.length) return
    const img = new Image()
    img.decoding = 'async'
    img.onload = img.onerror = () => {
      img.decode?.().catch(() => {})
      next()
    }
    img.src = ALL[i++]
    keep.push(img)
  }
  for (let k = 0; k < 3; k++) next()
}
