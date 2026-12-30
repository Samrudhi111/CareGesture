import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface ThemeCtx {
  dark: boolean
  toggleDark: () => void
  reducedMotion: boolean
  toggleReducedMotion: () => void
}

const Ctx = createContext<ThemeCtx>({
  dark: false,
  toggleDark: () => {},
  reducedMotion: false,
  toggleReducedMotion: () => {},
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('cg-theme')
    return saved ? saved === 'dark' : false
  })
  const [reducedMotion, setReducedMotion] = useState(() => {
    return localStorage.getItem('cg-reduced-motion') === 'true'
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('cg-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion)
    localStorage.setItem('cg-reduced-motion', String(reducedMotion))
  }, [reducedMotion])

  return (
    <Ctx.Provider
      value={{
        dark,
        toggleDark: () => setDark((d) => !d),
        reducedMotion,
        toggleReducedMotion: () => setReducedMotion((m) => !m),
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export const useTheme = () => useContext(Ctx)
