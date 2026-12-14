import './styles'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { AuthProvider } from './context/AuthContext'
import { SupervisorAuthProvider } from './context/SupervisorAuthContext'
import { StaffAuthProvider } from './context/StaffAuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { Toaster } from './components/ui/Toast'
import './lib/print'

const root = createRoot(document.getElementById('root')!)

root.render(
  <StrictMode>
    <ThemeProvider>
    <BrowserRouter>
      <AuthProvider>
        <SupervisorAuthProvider>
          <StaffAuthProvider>
            <App />
          </StaffAuthProvider>
        </SupervisorAuthProvider>
      </AuthProvider>
    </BrowserRouter>
      <Toaster />
    </ThemeProvider>
  </StrictMode>,
)

/* ── أخفِ الـ boot splash بعد ما يرندر React ── */
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const splash = document.getElementById('boot-splash')
    if (splash) {
      splash.classList.add('hidden')
      // احذفه من الـ DOM بعد انتهاء الـ transition
      splash.addEventListener('transitionend', () => splash.remove(), { once: true })
    }
  })
})
