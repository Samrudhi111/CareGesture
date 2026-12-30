import { useState } from 'react'
import { Camera, Plus, RefreshCw } from 'lucide-react'
import { Modal } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { CameraBadge, PillBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import type { Bed, CameraStatus } from '../../types'
import { formatDateTime } from '../../utils/format'

const cameraStates: CameraStatus[] = [
  'Connected',
  'Low Light',
  'Disconnected',
  'Recognition Unavailable',
  'Maintenance',
]

export default function Devices({ adminView = false }: { adminView?: boolean }) {
  const { beds, setCamera, toggleRecognition, updateBed, saveBed } = useData()
  const { wards, logEvent } = useAdmin()
  const { notify } = useToast()

  const [editing, setEditing] = useState<Bed | null>(null)
  const [adding, setAdding] = useState(false)
  const [deviceId, setDeviceId] = useState('')
  const [wardId, setWardId] = useState(wards[0]?.code ?? 'A')
  const [roomNumber, setRoomNumber] = useState('')
  const [bedNumber, setBedNumber] = useState('1')

  const connected = beds.filter((b) => b.camera === 'Connected').length
  const lowLight = beds.filter((b) => b.camera === 'Low Light').length
  const offline = beds.filter((b) => b.camera === 'Disconnected' || b.camera === 'Recognition Unavailable').length
  const maint = beds.filter((b) => b.camera === 'Maintenance').length

  const openEdit = (b: Bed) => {
    setEditing(b)
    setDeviceId(b.deviceId)
    setWardId(b.wardId)
    setRoomNumber(b.roomNumber)
    setBedNumber(b.bedNumber)
  }

  const handleSaveDevice = (e: React.FormEvent) => {
    e.preventDefault()
    if (!deviceId.trim()) {
      notify('Device ID is required.', 'error')
      return
    }
    if (editing) {
      updateBed(editing.id, { deviceId: deviceId.trim(), wardId, roomNumber: roomNumber.trim(), bedNumber: bedNumber.trim() })
      logEvent({
        action: 'Device Updated',
        module: 'Devices',
        description: `Updated device ${deviceId.trim()} on Ward ${wardId}, Room ${roomNumber}.`,
      })
      notify(`Updated ${deviceId.trim()}.`)
      setEditing(null)
    } else {
      saveBed('', { deviceId: deviceId.trim(), wardId, roomNumber: roomNumber.trim() || '104', bedNumber: bedNumber.trim() || '1', camera: 'Disconnected', recognition: false })
      logEvent({
        action: 'Device Registered',
        module: 'Devices',
        description: `Registered ${deviceId.trim()} on Ward ${wardId}, Room ${roomNumber || '104'}.`,
      })
      notify(`Registered ${deviceId.trim()}.`)
      setAdding(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={adminView ? 'Monitoring' : 'Patient & Device Monitoring'}
        title={adminView ? 'Device Management' : 'Devices & Cameras'}
        description="Simulated bedside camera health and recognition service controls. No real physical webcams are connected."
        badge={<PillBadge tone="amber">Simulated Statuses</PillBadge>}
        actions={
          adminView && (
            <button
              type="button"
              className="btn-p"
              onClick={() => {
                setDeviceId('')
                setRoomNumber('')
                setBedNumber('1')
                setAdding(true)
              }}
            >
              <Plus size={15} /> Register Device
            </button>
          )
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Connected" value={connected} icon={Camera} tone="mint" />
        <StatCard label="Low Light" value={lowLight} icon={Camera} tone="amber" />
        <StatCard label="Offline / Unavailable" value={offline} icon={Camera} tone="rose" />
        <StatCard label="Maintenance" value={maint} icon={Camera} tone="plum" />
      </section>

      <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="th">Device ID</th>
                <th className="th">Location</th>
                <th className="th">Patient</th>
                <th className="th">Camera Status</th>
                <th className="th">Recognition</th>
                <th className="th">Last Heartbeat</th>
                <th className="th">Last Activity</th>
                <th className="th text-right">Controls (Demo)</th>
              </tr>
            </thead>
            <tbody>
              {beds.map((b) => (
                <tr key={b.id} className="hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60">
                  <td className="td font-mono text-xs font-semibold whitespace-nowrap">
                    {b.deviceId || '—'}
                  </td>
                  <td className="td whitespace-nowrap text-xs">
                    Ward {b.wardId}, Rm {b.roomNumber}, Bed {b.bedNumber}
                  </td>
                  <td className="td whitespace-nowrap text-xs">
                    {b.patientRef || <span className="text-[#98A2B3]">Unoccupied</span>}
                  </td>
                  <td className="td whitespace-nowrap">
                    <CameraBadge status={b.camera} />
                  </td>
                  <td className="td whitespace-nowrap">
                    <PillBadge tone={b.recognition ? 'mint' : 'neutral'}>
                      {b.recognition ? 'Enabled' : 'Paused'}
                    </PillBadge>
                  </td>
                  <td className="td whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]">
                    {formatDateTime(b.lastHeartbeat)}
                  </td>
                  <td className="td whitespace-nowrap text-xs text-[#667085] dark:text-[#B8AEC9]">
                    {formatDateTime(b.lastActivity)}
                  </td>
                  <td className="td whitespace-nowrap text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <select
                        aria-label={`Simulate state for ${b.deviceId || b.id}`}
                        className="input !w-auto !py-1 !text-xs"
                        value={b.camera}
                        onChange={(e) => {
                          const next = e.target.value as CameraStatus
                          setCamera(b.id, next)
                          notify(`Simulated ${b.deviceId || b.id} → ${next}`, 'info')
                        }}
                      >
                        {cameraStates.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn !px-2.5 !py-1 !text-xs"
                        onClick={() => {
                          toggleRecognition(b.id)
                          notify(`${b.deviceId || b.id} recognition ${b.recognition ? 'paused' : 'enabled'}.`, 'info')
                        }}
                      >
                        {b.recognition ? 'Pause' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="btn !px-2 !py-1 !text-xs"
                        title="Simulate status check"
                        onClick={() => notify(`Simulated check: ${b.deviceId || b.id} reports "${b.camera}". No real camera probed.`, 'info')}
                      >
                        <RefreshCw size={13} />
                      </button>
                      {adminView && (
                        <button type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => openEdit(b)}>
                          Edit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={adding || !!editing}
        onClose={() => {
          setAdding(false)
          setEditing(null)
        }}
        size="sm"
        title={editing ? `Edit ${editing.deviceId || 'Device'}` : 'Register New Device'}
      >
        <form onSubmit={handleSaveDevice} className="space-y-4">
          <div>
            <label htmlFor="dev-id" className="label">Device ID</label>
            <input id="dev-id" className="input" value={deviceId} onChange={(e) => setDeviceId(e.target.value)} placeholder="e.g., CAM-A104" required />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="dev-ward" className="label">Ward</label>
              <select id="dev-ward" className="input" value={wardId} onChange={(e) => setWardId(e.target.value)}>
                {wards.map((w) => (
                  <option key={w.code} value={w.code}>Ward {w.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dev-room" className="label">Room</label>
              <input id="dev-room" className="input" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="104" required />
            </div>
            <div>
              <label htmlFor="dev-bed" className="label">Bed</label>
              <input id="dev-bed" className="input" value={bedNumber} onChange={(e) => setBedNumber(e.target.value)} placeholder="1" required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn" onClick={() => { setAdding(false); setEditing(null) }}>
              Cancel
            </button>
            <button type="submit" className="btn-p">
              {editing ? 'Save Changes' : 'Register Device'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
