import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Home from './Home'
import MikulasGame from './games/mikulas/MikulasGame'
import VanoceGame from './games/vanoce/VanoceGame'
import ZvykyGame from './games/zvyky/ZvykyGame'
import KraloveGame from './games/kralove/KraloveGame'
import './styles.css'
import './perf'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/mikulas" element={<MikulasGame />} />
        <Route path="/vanoce" element={<VanoceGame />} />
        <Route path="/zvyky" element={<ZvykyGame />} />
        <Route path="/kralove" element={<KraloveGame />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
