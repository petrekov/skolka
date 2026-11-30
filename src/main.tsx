import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import MikulasGame from './games/mikulas/MikulasGame'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MikulasGame />} />
        <Route path="/mikulas" element={<MikulasGame />} />
        <Route path="*" element={<MikulasGame />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
