import { useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import { ConfirmDialog } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'

export default function Settings() {
  const { settings, setSettings, logEvent } = useAdmin()
  const { resetDemoData } = useData()
  const { dark, toggleDark, reducedMotion, toggleReducedMotion } = useTheme()
  const { notify } = useToast()

  const [site, setSite] = useState(settings.site)
  const [threshold, setThreshold] = useState(settings.threshold)
  const [longWaitMinutes, setLongWaitMinutes] = useState(settings.longWaitMinutes)
  const [stabilityFrames, setStabilityFrames] = useState(settings.stabilityFrames)
  const [duplicateSuppression, setDuplicateSuppression] = useState(settings.duplicateSuppression)
  const [notificationsEnabled, setNotificationsEnabled] = useState(settings.notificationsEnabled)
  const [allowManualFallback, setAllowManualFallback] = useState(settings.allowManualFallback)
  const [compactTables, setCompactTables] = useState(settings.compactTables)
  const [confirmReset, setConfirmReset] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!site.trim()) {
      notify('Facility name is required.', 'error')
      return
    }
    setSettings({
      ...settings,
      site: site.trim(),
      threshold: Math.min(99, Math.max(50, Number(threshold))),
      longWaitMinutes: Math.max(1, Number(longWaitMinutes)),
      stabilityFrames: Math.max(3, Number(stabilityFrames)),
      duplicateSuppression,
      notificationsEnabled,
      allowManualFallback,
      compactTables,
    })
    logEvent({
      action: 'System Settings Updated',
      module: 'Settings',
      description: `Facility: "${site.trim()}", confidence threshold: ${threshold}%, long-wait warning: ${longWaitMinutes} min.`,
    })
    notify('System settings saved.')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="System Settings"
        description="Configure facility defaults, prototype gesture recognition thresholds, notification preferences, and accessibility options."
      />

      <form onSubmit={handleSave} className="space-y-5">
        <section className="card space-y-4">
          <h2 className="text-base font-semibold">Facility & Operational Defaults</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-site" className="label">Facility Name</label>
              <input id="set-site" className="input" value={site} onChange={(e) => setSite(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="set-wait" className="label">Long-Wait Highlight Threshold (minutes)</label>
              <input id="set-wait" type="number" min={1} max={60} className="input" value={longWaitMinutes} onChange={(e) => setLongWaitMinutes(Number(e.target.value))} />
            </div>
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="text-base font-semibold">Gesture Recognition Configuration (Prototype)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-thresh" className="label">Confidence Threshold (%)</label>
              <input id="set-thresh" type="number" min={50} max={99} className="input" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
              <p className="mt-1 text-xs text-[#667085] dark:text-[#B8AEC9]">
                Configuration value used in the Gesture Station simulation — <b>not</b> a guarantee of real-world recognition accuracy.
              </p>
            </div>
            <div>
              <label htmlFor="set-frames" className="label">Stability Frames (Planned ML)</label>
              <input id="set-frames" type="number" min={3} max={30} className="input" value={stabilityFrames} onChange={(e) => setStabilityFrames(Number(e.target.value))} />
              <p className="mt-1 text-xs text-[#667085] dark:text-[#B8AEC9]">
                Consecutive frames required before triggering a request in the future pipeline.
              </p>
            </div>
          </div>
          <div className="space-y-2.5 pt-1 text-sm">
            <label className="flex items-center gap-2.5">
              <input type="checkbox" checked={duplicateSuppression} onChange={(e) => setDuplicateSuppression(e.target.checked)} className="h-4 w-4 accent-[#514267]" />
              Suppress duplicate open gesture requests for the same bed and category
            </label>
            <label className="flex items-center gap-2.5">
              <input type="checkbox" checked={allowManualFallback} onChange={(e) => setAllowManualFallback(e.target.checked)} className="h-4 w-4 accent-[#514267]" />
              Keep manual touch communication fallback enabled (recommended)
            </label>
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="text-base font-semibold">Notifications, Display & Accessibility</h2>
          <div className="space-y-2.5 text-sm">
            <label className="flex items-center gap-2.5">
              <input type="checkbox" checked={notificationsEnabled} onChange={(e) => setNotificationsEnabled(e.target.checked)} className="h-4 w-4 accent-[#514267]" />
              Enable in-app operational notifications
            </label>
            <label className="flex items-center gap-2.5">
              <input type="checkbox" checked={compactTables} onChange={(e) => setCompactTables(e.target.checked)} className="h-4 w-4 accent-[#514267]" />
              Use compact row spacing in data tables
            </label>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-[#E4DDE9] pt-4 dark:border-[#3B334D]">
            <button type="button" className="btn" onClick={toggleDark}>
              Theme: {dark ? 'Dark' : 'Light'}
            </button>
            <button type="button" className="btn" onClick={toggleReducedMotion}>
              Reduced Motion: {reducedMotion ? 'On' : 'Off'}
            </button>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="btn-danger" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={15} /> Reset Demo Data
          </button>
          <button type="submit" className="btn-p">
            <Save size={15} /> Save Settings
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all demo data?"
        description="Restores sample patients, requests, wards, beds, staff, handovers, notifications, and settings to initial defaults."
        confirmLabel="Reset Data"
        danger
        onConfirm={() => {
          resetDemoData()
          notify('Demo dataset restored.', 'info')
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}
