import type { CSSProperties } from 'react'

/** Čert z vygenerovaného archu (assets-src/cert-pozy.png). Bez pózy = čert z dopisu. */
export default function CertImg({ pose, style }: { pose?: string; style?: CSSProperties }) {
  return (
    <img
      src={pose ? `/img/cert/${pose}.webp` : '/img/dopis/cert.webp'}
      alt="čert"
      draggable={false}
      onError={(e) => {
        // dokud nejsou pózy, použije se čert z dopisu
        const img = e.currentTarget
        if (!img.src.endsWith('/img/dopis/cert.webp')) img.src = '/img/dopis/cert.webp'
      }}
      style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'bottom', pointerEvents: 'none', ...style }}
    />
  )
}
