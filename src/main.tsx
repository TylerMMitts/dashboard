import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/patrick-hand/400.css'
import '@fontsource/caveat-brush/400.css'
import './index.css'
import { App } from './app/App'
import { startOffline } from './app/offline'
import { startGameBridge } from './game/bridge'
import { startStaff } from './game/staffClock'

startOffline()
startGameBridge()
startStaff()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
