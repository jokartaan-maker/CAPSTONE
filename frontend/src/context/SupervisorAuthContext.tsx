import {
  createContext, useContext, useEffect, useState, type ReactNode,
} from 'react'
import { supAuthApi } from '../api/supervisor/auth'
import { AUTH_EXPIRED_EVENT, setAuthToken, type AuthRole } from '../api/client'
import type { Supervisor } from '../types/supervisor'

const TOKEN_KEY = 'capstone_supervisor_token'

interface SupAuthCtx {
  supervisor:      Supervisor | null
  token:           string | null
  loading:         boolean
  isAuthenticated: boolean
  setSession:      (token: string, supervisor: Supervisor) => void
  logout:          () => Promise<void>
}

const Ctx = createContext<SupAuthCtx | undefined>(undefined)

export function SupervisorAuthProvider({ children }: { children: ReactNode }) {
  const [supervisor, setSupervisor] = useState<Supervisor | null>(null)
  const [token,      setToken]      = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [loading,    setLoading]    = useState(true)

  useEffect(() => { setAuthToken(token, 'supervisor') }, [token])

  useEffect(() => {
    let active = true
    if (!token) {
      const t = setTimeout(() => { if (active) setLoading(false) }, 400)
      return () => { active = false; clearTimeout(t) }
    }
    const start = Date.now()
    void (async () => {
      try {
        const res = await supAuthApi.me()
        if (active) setSupervisor(res.supervisor)
      } catch {
        if (active) {
          localStorage.removeItem(TOKEN_KEY)
          setAuthToken(null, 'supervisor'); setToken(null); setSupervisor(null)
        }
      } finally {
        if (active) {
          const wait = Math.max(0, 400 - (Date.now() - start))
          setTimeout(() => { if (active) setLoading(false) }, wait)
        }
      }
    })()
    return () => { active = false }
  }, [token])

  // الخادم رفض الـ token أثناء الاستخدام → إنهاء الجلسة محلياً
  useEffect(() => {
    const onExpired = (e: Event) => {
      if ((e as CustomEvent<AuthRole>).detail !== 'supervisor') return
      localStorage.removeItem(TOKEN_KEY)
      setAuthToken(null, 'supervisor'); setToken(null); setSupervisor(null)
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  const setSession = (newToken: string, sup: Supervisor) => {
    localStorage.setItem(TOKEN_KEY, newToken)
    setAuthToken(newToken, 'supervisor'); setToken(newToken); setSupervisor(sup)
  }

  const logout = async () => {
    try { await supAuthApi.logout() } catch { /* ignore */ }
    localStorage.removeItem(TOKEN_KEY)
    setAuthToken(null, 'supervisor'); setToken(null); setSupervisor(null)
  }

  return (
    <Ctx.Provider value={{
      supervisor, token, loading,
      isAuthenticated: !!token && !!supervisor,
      setSession, logout,
    }}>
      {children}
    </Ctx.Provider>
  )
}

export function useSupervisorAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSupervisorAuth must be inside SupervisorAuthProvider')
  return ctx
}
