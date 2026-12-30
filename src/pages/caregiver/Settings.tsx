import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { ConfirmDialog } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'

export default function CaregiverSettings() {
  const { settings, setSettings } = useAdmin()
  const { resetDemoData } = useData()
  const { dark, toggleDark, reducedMotion, toggleReducedMotion } = useTheme()
  const { notify } = useToast()
  const [confirmReset, setConfirmReset] = useState(false)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Preferences & Display Settings"
        description="Customize how the CareGesture caregiver workspace looks and notifies you on this device."
      />

      <section className="card divide-y divide-[#E4DDE9] dark:divide-[#3B334D]">
        <div className="flex items-center justify-between gap-4 py-4 first:pt-0">
          <div>
            <h2 className="text-sm font-semibold">Dark Mode</h2>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Switch between calm light and muted dark appearance.</p>
          </div>
          <button type="button" className="btn" onClick={toggleDark}>
            {dark ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <h2 className="text-sm font-semibold">Reduced Motion</h2>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Minimize animations and smooth transitions.</p>
          </div>
          <button type="button" className="btn" onClick={toggleReducedMotion}>
            {reducedMotion ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <h2 className="text-sm font-semibold">Compact Data Tables</h2>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Show tighter row spacing on Live Requests and History tables.</p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSettings((s) => ({ ...s, compactTables: !s.compactTables }))
              notify('Table density updated.', 'info')
            }}
          >
            {settings.compactTables ? 'Compact' : 'Comfortable'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-4 last:pb-0">
          <div>
            <h2 className="text-sm font-semibold">In-App Notifications</h2>
            <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">Enable workspace notification badges for new requests and device alerts.</p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSettings((s) => ({ ...s, notificationsEnabled: !s.notificationsEnabled }))
              notify('Notification preference saved.', 'info')
            }}
          >
            {settings.notificationsEnabled ? 'Enabled' : 'Muted'}
          </button>
        </div>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Reset Local Demo Data</h2>
          <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
            Restore all sample patients, requests, handovers, wards, and staff back to their initial defaults.
          </p>
        </div>
        <button type="button" className="btn-danger" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={15} /> Reset Demo Data
        </button>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all demo data?"
        description="This clears local changes stored in this browser and restores the original sample dataset."
        confirmLabel="Reset Data"
        danger
        onConfirm={() => {
          resetDemoData()
          notify('Demo data restored to defaults.', 'info')
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}
