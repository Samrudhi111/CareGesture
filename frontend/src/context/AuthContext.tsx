import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AuthUser, Role } from '../types'
import { loadStored, saveStored } from '../utils/format'

const AUTH_KEY = 'cg-auth-user'

interface AuthCtx {
  user: AuthUser | null
  role: Role | null
  login: (u: AuthUser) => void
  logout: () => void
  switchRole: (role: Role) => void
}

const Ctx = createContext<AuthCtx>({
  user: null,
  role: null,
  login: () => {},
  logout: () => {},
  switchRole: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => loadStored<AuthUser | null>(AUTH_KEY, null))

  useEffect(() => {
    if (user) saveStored(AUTH_KEY, user)
    else localStorage.removeItem(AUTH_KEY)
  }, [user])

  const login = (u: AuthUser) => setUser(u)
  const logout = () => setUser(null)
  const switchRole = (role: Role) => {
    if (!user) return
    setUser({ ...user, role })
  }

  return (
    <Ctx.Provider value={{ user, role: user?.role ?? null, login, logout, switchRole }}>
      {children}
    </Ctx.Provider>
  )
}

export const useAuth = () => useContext(Ctx)
