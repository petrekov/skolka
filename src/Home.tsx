import { useNavigate } from 'react-router-dom'
import Snow from './components/Snow'

export default function Home() {
  const nav = useNavigate()
  return (
    <div className="screen center">
      <Snow />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <h1 className="title">
          Hry pro školku <span className="emoji">🎈</span>
        </h1>
        <div className="home-grid">
          <button className="game-card" onClick={() => nav('/mikulas')}>
            <span className="emoji">😈</span>
            Mikulášská výprava
          </button>
          <button className="game-card soon" disabled>
            <span className="emoji">🎄</span>
            Brzy další…
          </button>
        </div>
      </div>
    </div>
  )
}
