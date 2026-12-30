import { useState } from 'react'
import { BedDouble, Building2, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog, Modal } from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { CameraBadge, PillBadge } from '../../components/common/StatusBadge'
import { useAdmin } from '../../context/AdminContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import type { Bed, Ward } from '../../types'

export default function Wards() {
  const { wards, setWards, logEvent } = useAdmin()
  const { beds, saveBed, updateBed, removeBed } = useData()
  const { notify } = useToast()

  const [wardModal, setWardModal] = useState(false)
  const [editWard, setEditWard] = useState<Ward | null>(null)
  const [wCode, setWCode] = useState('')
  const [wName, setWName] = useState('')
  const [wRooms, setWRooms] = useState('')

  const [bedModal, setBedModal] = useState(false)
  const [editBed, setEditBed] = useState<Bed | null>(null)
  const [bWard, setBWard] = useState(wards[0]?.code ?? 'A')
  const [bRoom, setBRoom] = useState('')
  const [bNum, setBNum] = useState('1')
  const [bDevice, setBDevice] = useState('')

  const [deleteWardCode, setDeleteWardCode] = useState<string | null>(null)
  const [deleteBedId, setDeleteBedId] = useState<string | null>(null)

  const openAddWard = () => {
    setEditWard(null)
    setWCode('')
    setWName('')
    setWRooms('')
    setWardModal(true)
  }

  const openEditWard = (w: Ward) => {
    setEditWard(w)
    setWCode(w.code)
    setWName(w.name)
    setWRooms(w.rooms.join(', '))
    setWardModal(true)
  }

  const handleSaveWard = (e: React.FormEvent) => {
    e.preventDefault()
    const code = wCode.trim().toUpperCase()
    const name = wName.trim()
    const rooms = wRooms.split(',').map((r) => r.trim()).filter(Boolean)
    if (!code || !name) {
      notify('Ward code and name are required.', 'error')
      return
    }
    if (!editWard && wards.some((w) => w.code === code)) {
      notify(`Ward ${code} already exists.`, 'error')
      return
    }
    if (editWard) {
      setWards((prev) => prev.map((w) => (w.code === editWard.code ? { ...w, name, rooms } : w)))
      logEvent({ action: 'Ward Updated', module: 'Wards & Beds', description: `Updated Ward ${code} (${name}).` })
      notify(`Updated Ward ${code}.`)
    } else {
      setWards((prev) => [...prev, { code, name, rooms: rooms.length ? rooms : [`${code}01`] }])
      logEvent({ action: 'Ward Added', module: 'Wards & Beds', description: `Added Ward ${code} (${name}).` })
      notify(`Added Ward ${code}.`)
    }
    setWardModal(false)
  }

  const confirmRemoveWard = () => {
    if (!deleteWardCode) return
    const inUse = beds.some((b) => b.wardId === deleteWardCode)
    if (inUse) {
      notify(`Cannot remove Ward ${deleteWardCode} while beds are still assigned.`, 'error')
      return
    }
    setWards((prev) => prev.filter((w) => w.code !== deleteWardCode))
    logEvent({ action: 'Ward Removed', module: 'Wards & Beds', description: `Removed empty Ward ${deleteWardCode}.` })
    notify(`Removed Ward ${deleteWardCode}.`, 'info')
  }

  const handleSaveBed = (e: React.FormEvent) => {
    e.preventDefault()
    if (!bRoom.trim() || !bNum.trim()) {
      notify('Room and bed number are required.', 'error')
      return
    }
    const collision = beds.find(
      (b) => b.id !== editBed?.id && b.wardId === bWard && b.roomNumber === bRoom.trim() && b.bedNumber === bNum.trim()
    )
    if (collision) {
      notify('That ward, room, and bed already exist.', 'error')
      return
    }
    if (editBed) {
      updateBed(editBed.id, { wardId: bWard, roomNumber: bRoom.trim(), bedNumber: bNum.trim(), deviceId: bDevice.trim() })
      logEvent({ action: 'Bed Updated', module: 'Wards & Beds', description: `Updated Ward ${bWard}, Rm ${bRoom}, Bed ${bNum}.` })
      notify('Bed updated.')
    } else {
      saveBed('', { wardId: bWard, roomNumber: bRoom.trim(), bedNumber: bNum.trim(), deviceId: bDevice.trim() })
      // Auto-register room in ward if not listed
      setWards((prev) =>
        prev.map((w) =>
          w.code === bWard && !w.rooms.includes(bRoom.trim())
            ? { ...w, rooms: [...w.rooms, bRoom.trim()] }
            : w
        )
      )
      logEvent({ action: 'Bed Added', module: 'Wards & Beds', description: `Added Ward ${bWard}, Rm ${bRoom}, Bed ${bNum}.` })
      notify('Bed added.')
    }
    setBedModal(false)
  }

  const confirmRemoveBed = () => {
    if (!deleteBedId) return
    const ok = removeBed(deleteBedId)
    if (!ok) {
      notify('Cannot remove a bed with open requests.', 'error')
      return
    }
    logEvent({ action: 'Bed Removed', module: 'Wards & Beds', description: `Removed bed ${deleteBedId}.` })
    notify('Bed removed.', 'info')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hospital Operations"
        title="Wards, Rooms & Beds"
        description="Manage facility wards, room lists, bed occupancy, and camera device assignments with safeguards against deleting resources in use."
        actions={
          <>
            <button type="button" className="btn" onClick={openAddWard}>
              <Building2 size={15} /> Add Ward
            </button>
            <button
              type="button"
              className="btn-p"
              onClick={() => {
                setEditBed(null)
                setBWard(wards[0]?.code ?? 'A')
                setBRoom('')
                setBNum('1')
                setBDevice('')
                setBedModal(true)
              }}
            >
              <Plus size={15} /> Add Bed
            </button>
          </>
        }
      />

      {/* Ward overview cards */}
      <section className="grid gap-4 md:grid-cols-3">
        {wards.map((w) => {
          const wardBeds = beds.filter((b) => b.wardId === w.code)
          const occupied = wardBeds.filter((b) => !!b.patientRef).length
          const pct = wardBeds.length ? Math.round((occupied / wardBeds.length) * 100) : 0
          return (
            <article key={w.code} className="card space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <PillBadge tone="lavender">Ward {w.code}</PillBadge>
                  <h2 className="mt-2 text-lg font-bold">{w.name}</h2>
                  <p className="text-xs text-[#667085] dark:text-[#B8AEC9]">
                    Rooms: {w.rooms.join(', ') || 'None'}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => openEditWard(w)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger !px-2 !py-1 !text-xs"
                    aria-label={`Remove Ward ${w.code}`}
                    onClick={() => setDeleteWardCode(w.code)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8F7FA] p-3 text-center text-xs dark:bg-[#1B1726]">
                <div><p className="text-base font-bold">{w.rooms.length}</p><p className="text-[#667085]">Rooms</p></div>
                <div><p className="text-base font-bold">{occupied}</p><p className="text-[#667085]">Occupied</p></div>
                <div><p className="text-base font-bold">{wardBeds.length - occupied}</p><p className="text-[#667085]">Available</p></div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-[#667085]">
                  <span>Occupancy</span>
                  <span className="font-semibold">{pct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EDE7F4] dark:bg-[#312844]">
                  <div className="h-full rounded-full bg-[#514267] dark:bg-[#8E76B3]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </article>
          )
        })}
      </section>

      {/* Beds directory */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <BedDouble size={18} className="text-[#9B87B8]" /> Registered Beds & Devices
        </h2>
        <div className="overflow-hidden rounded-xl border border-[#E4DDE9] bg-white shadow-card dark:border-[#3B334D] dark:bg-[#211C2C]">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className="th">Ward</th>
                  <th className="th">Room</th>
                  <th className="th">Bed</th>
                  <th className="th">Patient</th>
                  <th className="th">Device ID</th>
                  <th className="th">Camera Status</th>
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {beds.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8F7FA] dark:hover:bg-[#2A2438]/60">
                    <td className="td font-semibold">Ward {b.wardId}</td>
                    <td className="td">{b.roomNumber}</td>
                    <td className="td">{b.bedNumber}</td>
                    <td className="td text-xs">
                      {b.patientRef ? (
                        <PillBadge tone="mint">{b.patientRef}</PillBadge>
                      ) : (
                        <span className="text-[#98A2B3]">Available</span>
                      )}
                    </td>
                    <td className="td font-mono text-xs">{b.deviceId || '—'}</td>
                    <td className="td"><CameraBadge status={b.camera} /></td>
                    <td className="td text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          className="btn !px-2.5 !py-1 !text-xs"
                          onClick={() => {
                            setEditBed(b)
                            setBWard(b.wardId)
                            setBRoom(b.roomNumber)
                            setBNum(b.bedNumber)
                            setBDevice(b.deviceId)
                            setBedModal(true)
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger !px-2 !py-1 !text-xs"
                          aria-label={`Remove Bed ${b.bedNumber} Room ${b.roomNumber}`}
                          onClick={() => setDeleteBedId(b.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <Modal open={wardModal} onClose={() => setWardModal(false)} size="sm" title={editWard ? `Edit Ward ${editWard.code}` : 'Add Ward'}>
        <form onSubmit={handleSaveWard} className="space-y-4">
          <div>
            <label htmlFor="w-code" className="label">Ward Code</label>
            <input id="w-code" className="input" maxLength={4} value={wCode} disabled={!!editWard} onChange={(e) => setWCode(e.target.value)} placeholder="e.g., D" required />
          </div>
          <div>
            <label htmlFor="w-name" className="label">Ward Name</label>
            <input id="w-name" className="input" value={wName} onChange={(e) => setWName(e.target.value)} placeholder="e.g., Rehabilitation" required />
          </div>
          <div>
            <label htmlFor="w-rooms" className="label">Rooms (comma-separated)</label>
            <input id="w-rooms" className="input" value={wRooms} onChange={(e) => setWRooms(e.target.value)} placeholder="401, 402, 403" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn" onClick={() => setWardModal(false)}>Cancel</button>
            <button type="submit" className="btn-p">Save Ward</button>
          </div>
        </form>
      </Modal>

      <Modal open={bedModal} onClose={() => setBedModal(false)} size="sm" title={editBed ? 'Edit Bed' : 'Add Bed'}>
        <form onSubmit={handleSaveBed} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="b-ward" className="label">Ward</label>
              <select id="b-ward" className="input" value={bWard} onChange={(e) => setBWard(e.target.value)}>
                {wards.map((w) => <option key={w.code} value={w.code}>{w.code}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="b-room" className="label">Room</label>
              <input id="b-room" className="input" value={bRoom} onChange={(e) => setBRoom(e.target.value)} placeholder="104" required />
            </div>
            <div>
              <label htmlFor="b-num" className="label">Bed</label>
              <input id="b-num" className="input" value={bNum} onChange={(e) => setBNum(e.target.value)} placeholder="1" required />
            </div>
          </div>
          <div>
            <label htmlFor="b-dev" className="label">Assigned Device ID (optional)</label>
            <input id="b-dev" className="input" value={bDevice} onChange={(e) => setBDevice(e.target.value)} placeholder="CAM-A104" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn" onClick={() => setBedModal(false)}>Cancel</button>
            <button type="submit" className="btn-p">Save Bed</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteWardCode}
        title={`Remove Ward ${deleteWardCode}?`}
        description="Wards with assigned beds cannot be removed. Ensure all beds are reassigned or removed first."
        confirmLabel="Remove Ward"
        danger
        onConfirm={confirmRemoveWard}
        onCancel={() => setDeleteWardCode(null)}
      />

      <ConfirmDialog
        open={!!deleteBedId}
        title="Remove this bed?"
        description="Beds with active/open patient requests cannot be removed."
        confirmLabel="Remove Bed"
        danger
        onConfirm={confirmRemoveBed}
        onCancel={() => setDeleteBedId(null)}
      />
    </div>
  )
}
