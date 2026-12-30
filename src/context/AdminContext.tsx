import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { sampleAudit, sampleStaff, sampleWards } from '../data/mock'
import type { AuditEntry, Role, StaffMember, SystemSettings, Ward } from '../types'
import { loadStored, saveStored } from '../utils/format'

const defaultSettings: SystemSettings = {
  site: 'CareGesture Demo Hospital',
  threshold: 80,
  longWaitMinutes: 5,
  stabilityFrames: 8,
  duplicateSuppression: true,
  notificationsEnabled: true,
  soundAlertVisual: true,
  compactTables: false,
  allowManualFallback: true,
}

const KEYS = {
  staff: 'cg-staff-v2',
  wards: 'cg-wards-v2',
  off: 'cg-gestures-off-v2',
  settings: 'cg-settings-v2',
  audit: 'cg-audit-v2',
}

function useStore() {
  const [staff, setStaff] = useState<StaffMember[]>(() => loadStored(KEYS.staff, sampleStaff))
  const [wards, setWards] = useState<Ward[]>(() => loadStored(KEYS.wards, sampleWards))
  const [off, setOff] = useState<string[]>(() => loadStored(KEYS.off, []))
  const [settings, setSettings] = useState<SystemSettings>(() => loadStored(KEYS.settings, defaultSettings))
  const [audit, setAudit] = useState<AuditEntry[]>(() => loadStored(KEYS.audit, sampleAudit))

  useEffect(() => saveStored(KEYS.staff, staff), [staff])
  useEffect(() => saveStored(KEYS.wards, wards), [wards])
  useEffect(() => saveStored(KEYS.off, off), [off])
  useEffect(() => saveStored(KEYS.settings, settings), [settings])
  useEffect(() => saveStored(KEYS.audit, audit), [audit])

  const logEvent = (entry: {
    action: string
    module: AuditEntry['module']
    description: string
    user?: string
    role?: Role | 'system'
  }) => {
    setAudit((prev) => [
      {
        id: `AUD-${1001 + prev.length}`,
        at: new Date().toISOString(),
        user: entry.user ?? 'Demo User',
        role: entry.role ?? 'admin',
        action: entry.action,
        module: entry.module,
        description: entry.description,
      },
      ...prev,
    ])
  }

  const resetAdminData = () => {
    setStaff(sampleStaff)
    setWards(sampleWards)
    setOff([])
    setSettings(defaultSettings)
    setAudit(sampleAudit)
  }

  return {
    staff,
    setStaff,
    wards,
    setWards,
    off,
    setOff,
    settings,
    setSettings,
    audit,
    logEvent,
    resetAdminData,
  }
}

const Ctx = createContext<ReturnType<typeof useStore> | null>(null)

export const AdminProvider = ({ children }: { children: ReactNode }) => (
  <Ctx.Provider value={useStore()}>{children}</Ctx.Provider>
)

export const useAdmin = () => {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider')
  return ctx
}
