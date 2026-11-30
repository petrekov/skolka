import type { CSSProperties } from 'react'

// Roztomilý čert jako kloubová SVG loutka. Každá póza = úhly kloubů,
// CSS přechody mezi nimi dělají plynulý pohyb.
//
// Úhly: S = rameno (0 = ruka visí dolů, 90 = do boku, 180 = nahoru), E = loket
// H = kyčel (0 = noha rovně, + = do boku), K = koleno. Kladné = směrem ven/nahoru.

export type Pose = {
  lS: number
  lE: number
  rS: number
  rE: number
  lH: number
  lK: number
  rH: number
  rK: number
  y: number
  rot: number
  head: number
  tail: number
  flip: 1 | -1
  mouth: 'smile' | 'open' | 'tongue'
}

export const STAND: Pose = { lS: 14, lE: -12, rS: 14, rE: -12, lH: 4, lK: -4, rH: 4, rK: -4, y: 0, rot: 0, head: 0, tail: 0, flip: 1, mouth: 'tongue' }

const FUR = '#2e2226'
const FUR2 = '#4b3940'
const SKIN = '#f0bd93'
const ARM = '#46353c'
const HAND = '#6e5862'
const OUTLINE = '#130c0f'
const HORN = '#f4e6c6'
const SPRING = 'cubic-bezier(.34,1.5,.64,1)'

function furPath(cx: number, cy: number, rx: number, ry: number, n: number, amp: number) {
  let d = ''
  let pqx = 0
  let pqy = 0
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    const a2 = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2
    const x = cx + Math.cos(a) * rx
    const y = cy + Math.sin(a) * ry
    const qx = cx + Math.cos(a2) * rx * (1 + amp)
    const qy = cy + Math.sin(a2) * ry * (1 + amp)
    d += i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : ` Q${pqx.toFixed(1)} ${pqy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
    pqx = qx
    pqy = qy
  }
  return d + 'Z'
}

const TORSO = furPath(200, 298, 76, 90, 26, 0.09)
const HEAD = furPath(200, 152, 80, 74, 22, 0.1)

function rot(deg: number, x: number, y: number, dur = 0.45): CSSProperties {
  return { transform: `rotate(${deg}deg)`, transformOrigin: `${x}px ${y}px`, transition: `transform ${dur}s ${SPRING}` }
}

function Arm({ x, y, a, b, side }: { x: number; y: number; a: number; b: number; side: 1 | -1 }) {
  const L1 = 72
  const L2 = 64
  return (
    <g style={rot(a * side, x, y)}>
      <line x1={x} y1={y} x2={x} y2={y + L1} stroke={OUTLINE} strokeWidth={36} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x} y2={y + L1} stroke={ARM} strokeWidth={28} strokeLinecap="round" />
      <g style={rot(b * side, x, y + L1)}>
        <line x1={x} y1={y + L1} x2={x} y2={y + L1 + L2} stroke={OUTLINE} strokeWidth={32} strokeLinecap="round" />
        <line x1={x} y1={y + L1} x2={x} y2={y + L1 + L2} stroke={ARM} strokeWidth={24} strokeLinecap="round" />
        <circle cx={x} cy={y + L1 + L2 + 6} r={19} fill={OUTLINE} />
        <circle cx={x} cy={y + L1 + L2 + 6} r={15} fill={HAND} />
        {[-9, 0, 9].map((dx) => (
          <path key={dx} d={`M${x + dx - 3} ${y + L1 + L2 + 19} l3 9 l3 -9z`} fill={HORN} />
        ))}
      </g>
    </g>
  )
}

function Leg({ x, y, a, b, side }: { x: number; y: number; a: number; b: number; side: 1 | -1 }) {
  const L1 = 58
  const L2 = 62
  const fy = y + L1 + L2
  return (
    <g style={rot(a * side, x, y)}>
      <line x1={x} y1={y} x2={x} y2={y + L1} stroke={FUR} strokeWidth={36} strokeLinecap="round" />
      <g style={rot(b * side, x, y + L1)}>
        <line x1={x} y1={y + L1} x2={x} y2={fy} stroke={FUR} strokeWidth={30} strokeLinecap="round" />
        {side === 1 ? (
          // chlupatá tlapka
          <ellipse cx={x - 10} cy={fy + 6} rx={28} ry={14} fill={FUR2} />
        ) : (
          // kopyto
          <g>
            <path d={`M${x - 20} ${fy - 4} h40 l6 20 h-52z`} fill="#6b5b55" />
            <line x1={x + 3} y1={fy + 2} x2={x + 3} y2={fy + 16} stroke="#3a302c" strokeWidth={4} />
          </g>
        )}
      </g>
    </g>
  )
}

export default function Cert({ pose, style }: { pose: Partial<Pose>; style?: CSSProperties }) {
  const p = { ...STAND, ...pose }
  return (
    <svg
      viewBox="0 0 400 520"
      style={{
        width: '100%',
        height: '100%',
        overflow: 'visible',
        transform: `scaleX(${p.flip})`,
        transition: `transform 0.5s ease-in-out`,
        ...style,
      }}
    >
      <style>{`
        @keyframes cert-blink { 0%, 92%, 100% { transform: scaleY(1) } 95% { transform: scaleY(0.1) } }
        .cert-eyes { animation: cert-blink 4.5s infinite; transform-origin: 200px 150px; }
      `}</style>
      <ellipse cx={200} cy={505} rx={120} ry={14} fill="rgba(0,0,0,0.35)" />
      <g style={{ transform: `translateY(${p.y}px)`, transition: `transform 0.4s ${SPRING}` }}>
        <g style={rot(p.rot, 200, 380)}>
          {/* ocas */}
          <g style={rot(p.tail, 226, 388, 0.5)}>
            <path d="M226 388 C 290 410, 320 360, 330 300" fill="none" stroke={FUR} strokeWidth={11} strokeLinecap="round" />
            <path d="M330 278 l-20 32 l40 2z" fill="#d6203a" />
          </g>
          <Leg x={172} y={368} a={p.lH} b={p.lK} side={1} />
          <Leg x={228} y={368} a={p.rH} b={p.rK} side={-1} />
          <path d={TORSO} fill={FUR} />
          <ellipse cx={200} cy={318} rx={46} ry={56} fill={FUR2} />
          <Arm x={136} y={236} a={p.lS} b={p.lE} side={1} />
          <Arm x={264} y={236} a={p.rS} b={p.rE} side={-1} />
          {/* hlava */}
          <g style={rot(p.head, 200, 220)}>
            {/* rohy */}
            <path d="M150 100 C 130 80, 118 50, 128 18 C 145 50, 160 70, 176 88z" fill={HORN} stroke="#c2a374" strokeWidth={4} />
            <path d="M250 100 C 270 80, 282 50, 272 18 C 255 50, 240 70, 224 88z" fill={HORN} stroke="#c2a374" strokeWidth={4} />
            {/* uši */}
            <path d="M126 140 L 80 112 L 124 176z" fill={SKIN} stroke={FUR} strokeWidth={8} strokeLinejoin="round" />
            <path d="M274 140 L 320 112 L 276 176z" fill={SKIN} stroke={FUR} strokeWidth={8} strokeLinejoin="round" />
            <path d={HEAD} fill={FUR} />
            <path d="M200 222 l-16 -14 h32z" fill={FUR} />
            <ellipse cx={200} cy={162} rx={58} ry={52} fill={SKIN} />
            <circle cx={163} cy={182} r={10} fill="#ff7d7d" opacity={0.55} />
            <circle cx={237} cy={182} r={10} fill="#ff7d7d" opacity={0.55} />
            <g className="cert-eyes">
              <ellipse cx={178} cy={150} rx={14} ry={16} fill="#fff" />
              <ellipse cx={222} cy={150} rx={14} ry={16} fill="#fff" />
              <circle cx={181} cy={153} r={8} fill="#1b1014" />
              <circle cx={225} cy={153} r={8} fill="#1b1014" />
              <circle cx={184} cy={149} r={3} fill="#fff" />
              <circle cx={228} cy={149} r={3} fill="#fff" />
            </g>
            <path d="M160 128 L 192 138" stroke={FUR} strokeWidth={8} strokeLinecap="round" />
            <path d="M240 128 L 208 138" stroke={FUR} strokeWidth={8} strokeLinecap="round" />
            <ellipse cx={200} cy={170} rx={9} ry={6} fill="#b5523f" />
            {p.mouth === 'open' ? (
              <g>
                <ellipse cx={200} cy={194} rx={20} ry={16} fill="#6e1020" />
                <ellipse cx={200} cy={203} rx={11} ry={6} fill="#e2334a" />
                <path d="M186 181 l4 9 l4 -9z M206 181 l4 9 l4 -9z" fill="#fff" />
              </g>
            ) : (
              <g>
                <path d="M174 184 Q 200 206 226 184" fill="none" stroke="#6e1020" strokeWidth={5} strokeLinecap="round" />
                <path d="M182 187 l4 8 l4 -7z M210 187 l4 7 l4 -8z" fill="#fff" />
                {p.mouth === 'tongue' && <path d="M199 194 q 4 18 12 16 q 8 -2 2 -18z" fill="#e2334a" />}
              </g>
            )}
          </g>
        </g>
      </g>
    </svg>
  )
}
