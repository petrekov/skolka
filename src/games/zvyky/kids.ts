// Kolik je dnes dětí – zadá se jednou na začátku hry a používají ho perníčky i střevíčky.
// Pamatuje si to i po obnovení stránky (když učitelka přeskočí rovnou na jinou hru).

const KEY = 'skolka-zvyky-deti'
export const MAX_KIDS = 40

export function getKids(): number {
  const n = Number(localStorage.getItem(KEY))
  return n > 0 && n <= MAX_KIDS ? n : 20
}

export function setKids(n: number) {
  localStorage.setItem(KEY, String(Math.max(1, Math.min(MAX_KIDS, Math.round(n)))))
}
