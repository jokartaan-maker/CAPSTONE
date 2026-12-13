/**
 * جلسات اللجنة والإدارة. المنطق واحد، ولكل دور token و context مستقلان،
 * فيمكن فتح أكثر من بوابة في نفس المتصفح دون تعارض.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type Context, type ReactNode } from 'react'
import { staffAuthApi, type StaffRole } from '../api/staffAuth'
import { ApiError, AUTH_EXPIRED_EVENT, setAuthToken, type AuthRole } from '../api/client'
import type { CommitteeMember } from '../types/committee'
import type { Admin } from '../types/admin'

interface StaffUsers { committee: CommitteeMember; admin: Admin }

/** اسم الحقل الذي يحمل المستخدم في ردود login و me */
const USER_KEY: Record<StaffRole, string> = { committee: 'member', admin: 'admin' }

interface StaffAuth<U> {
  user:            U | null
  loading:         boolean
  isAuthenticated: boolean
  login:           (email: string, password: string, remember: boolean) => Promise<void>
  logout:          () => Promise<void>
}

const CommitteeCtx = createContext<StaffAuth<CommitteeMember> | null>(null)
const AdminCtx     = createContext<StaffAuth<Admin> | null>(null)

function RoleProvider<R extends StaffRole>({ role, ctx, children }: {
  role: R; ctx: Context<StaffAuth<StaffUsers[R]> | null>; children: ReactNode
}) {
  const storageKey = `capstone_${role}_token`
  const [user,    setUser]    = useState<StaffUsers[R] | null>(null)
  const [loading, setLoading] = useState(() => !!localStorage.getItem(storageKey))

  const clear = useCallback(() => {
    localStorage.removeItem(storageKey)
    setAuthToken(null, role); setUser(null)
  }, [role, storageKey])

  // استعادة الجلسة المحفوظة عند فتح الموقع
  useEffect(() => {
    const token = localStorage.getItem(storageKey)
    if (!token) return
    let active = true
    setAuthToken(token, role)
    staffAuthApi.me(role)
      .then(res => { if (active) setUser(res[USER_KEY[role]] as StaffUsers[R]) })
      .catch(e => {
        if (!active) return
        // عطل شبكة أو خادم لا يعني أن الجلسة انتهت: نُبقي الـ token للمحاولة التالية
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) clear()
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [role, storageKey, clear])

  useEffect(() => {
    const onExpired = (e: Event) => { if ((e as CustomEvent<AuthRole>).detail === role) clear() }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [role, clear])

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const res = await staffAuthApi.login(role, { email, password, remember })
    localStorage.setItem(storageKey, res.token)
    setAuthToken(res.token, role)
    setUser(res[USER_KEY[role]] as StaffUsers[R])
  }, [role, storageKey])

  const logout = useCallback(async () => {
    try { await staffAuthApi.logout(role) } catch { /* نخرج محلياً في كل الأحوال */ }
    clear()
  }, [role, clear])

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: !!user, login, logout }),
    [user, loading, login, logout],
  )
  return <ctx.Provider value={value}>{children}</ctx.Provider>
}

export function StaffAuthProvider({ children }: { children: ReactNode }) {
  return (
    <RoleProvider role="committee" ctx={CommitteeCtx}>
      <RoleProvider role="admin" ctx={AdminCtx}>{children}</RoleProvider>
    </RoleProvider>
  )
}

function must<T>(v: T | null): T {
  if (!v) throw new Error('StaffAuthProvider is missing')
  return v
}
export const useCommitteeAuth = () => must(useContext(CommitteeCtx))
export const useAdminAuth     = () => must(useContext(AdminCtx))

/** للمكوّنات المشتركة بين الدورين */
export function useStaffAuth(role: StaffRole): StaffAuth<CommitteeMember | Admin> {
  const committee = useCommitteeAuth()
  const admin     = useAdminAuth()
  return role === 'committee' ? committee : admin
}
