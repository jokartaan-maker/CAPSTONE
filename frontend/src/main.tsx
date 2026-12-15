import './styles'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { App } from './App'
import { AuthProvider } from './context/AuthContext'
import { SupervisorAuthProvider } from './context/SupervisorAuthContext'
import { StaffAuthProvider } from './context/StaffAuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { Toaster } from './components/ui/Toast'
import { OfflineBar } from './components/ui/OfflineBar'
import './lib/print'

/* المسارات كلها في App. هذا النوع من الراوتر يسمح بإيقاف الانتقال عند وجود كتابة لم تُحفظ */
const router = createBrowserRouter([{
  path: '*',
  element: (
    <AuthProvider>
      <SupervisorAuthProvider>
        <StaffAuthProvider>
          <App />
        </StaffAuthProvider>
      </SupervisorAuthProvider>
    </AuthProvider>
  ),
}])

const root = createRoot(document.getElementById('root')!)

root.render(
  <StrictMode>
    <ThemeProvider>
      <RouterProvider router={router} />
      <Toaster />
      <OfflineBar />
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
