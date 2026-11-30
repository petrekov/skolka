import Cert from './Cert'
import { POSES } from './Dance'

/** Ladicí přehled všech póz čerta: /mikulas/pozy */
export default function PoseSheet() {
  return (
    <div style={{ height: '100%', overflow: 'auto', background: '#2a1650', padding: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
        {POSES.flatMap((p) =>
          p.frames.map((f, i) => (
            <div key={p.label + i} style={{ background: '#3b1758', borderRadius: 12, padding: 8, textAlign: 'center' }}>
              <div style={{ height: 260 }}>
                <Cert pose={f} />
              </div>
              <b>
                {p.label} {i + 1}
              </b>
            </div>
          )),
        )}
      </div>
    </div>
  )
}
