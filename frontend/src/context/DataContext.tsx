import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { sampleBeds, sampleHandovers, sampleNotifications } from '../data/mock'
import { requestService } from '../services/requestService'
import type { Bed, CameraStatus, CareRequest, Gesture, HandoverNote, NotificationItem, Status } from '../types'
import { isRequestOpen, loadStored, saveStored } from '../utils/format'
import { useAdmin } from './AdminContext'

const KEYS = {
  beds: 'cg-beds-v2',
  handovers: 'cg-handovers-v2',
  notifications: 'cg-notifications-v2',
}

function useStore() {
  const [requests, setRequests] = useState<CareRequest[]>([])
  const [beds, setBeds] = useState<Bed[]>(() => loadStored(KEYS.beds, sampleBeds))
  const [handovers, setHandovers] = useState<HandoverNote[]>(() => loadStored(KEYS.handovers, sampleHandovers))
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStored(KEYS.notifications, sampleNotifications)
  )
  const { logEvent, settings, resetAdminData } = useAdmin()

  useEffect(() => {
    requestService.list().then(setRequests)
  }, [])

  // Keep open tabs of the same browser in step (patient tab and caregiver tab).
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === 'cg-requests-v2') requestService.reload().then(setRequests)
      if (event.key === KEYS.beds) setBeds(loadStored(KEYS.beds, sampleBeds))
      if (event.key === KEYS.notifications) setNotifications(loadStored(KEYS.notifications, sampleNotifications))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => saveStored(KEYS.beds, beds), [beds])
  useEffect(() => saveStored(KEYS.handovers, handovers), [handovers])
  useEffect(() => saveStored(KEYS.notifications, notifications), [notifications])

  const pushNotification = (n: Omit<NotificationItem, 'id' | 'at' | 'read'>) => {
    setNotifications((prev) => [
      { ...n, id: `N-${crypto.randomUUID().slice(0, 8)}`, at: new Date().toISOString(), read: false },
      ...prev,
    ])
  }

  const addNote = async (id: string, text: string, by = 'Priya Nair') => {
    const list = await requestService.addNote(id, text, by)
    setRequests(list)
    logEvent({
      action: 'Follow-up Added',
      module: 'Requests',
      user: by,
      role: 'nurse',
      description: `Note added to ${id}: "${text}"`,
    })
  }

  const setStatus = async (id: string, status: Status, by = 'Priya Nair', role: 'patient' | 'nurse' | 'admin' = 'nurse') => {
    const list = await requestService.setStatus(id, status, by)
    setRequests(list)
    const target = list.find((r) => r.id === id)
    logEvent({
      action: `Status: ${status}`,
      module: 'Requests',
      user: by,
      role,
      description: `${id} (${target?.requestType ?? 'Request'}) moved to ${status}.`,
    })
    if (status === 'Acknowledged' || status === 'Completed') {
      pushNotification({
        title: `Request ${status.toLowerCase()}`,
        message: `${id} (${target?.requestType ?? 'Request'}) in Room ${target?.roomNumber ?? '—'} marked ${status}.`,
        kind: 'request',
        linkTo: '/caregiver/requests',
      })
    }
  }

  const create = async (
    bedId: string,
    type: Gesture,
    confidence: number | null,
    note = '',
    by = 'Demo User',
    role: 'patient' | 'nurse' | 'admin' | 'system' = confidence === null ? 'nurse' : 'system'
  ) => {
    const b = beds.find((x) => x.id === bedId)
    if (!b) return null
    const res = await requestService.create(
      {
        bedId,
        patientRef: b.patientRef || 'Unassigned',
        wardId: b.wardId,
        roomNumber: b.roomNumber,
        bedNumber: b.bedNumber,
        requestType: type,
        gestureType: confidence === null ? null : type,
        source: confidence === null ? 'Manual' : 'Gesture',
        confidence,
        note: note.trim() || undefined,
      },
      by,
      settings.duplicateSuppression
    )
    if (!res) return null
    setRequests(res.list)
    setBeds((prev) =>
      prev.map((bed) =>
        bed.id === bedId ? { ...bed, lastActivity: new Date().toISOString() } : bed
      )
    )
    pushNotification({
      title: confidence === null ? 'New manual request' : 'New gesture request',
      message: `${res.created.id} (${type}) for ${b.patientRef || `Bed ${b.bedNumber}`} in Ward ${b.wardId}, Room ${b.roomNumber}.`,
      kind: 'request',
      linkTo: '/caregiver/requests',
    })
    logEvent({
      action: 'Request Created',
      module: 'Requests',
      user: by,
      role,
      description: `${res.created.id} (${type}, ${confidence === null ? 'Manual' : 'Gesture'}) for Ward ${b.wardId}, Room ${b.roomNumber}.`,
    })
    return res.created
  }

  const saveBed = (id: string, patch: Partial<Bed>) => {
    if (id) {
      setBeds((all) => all.map((b) => (b.id === id ? { ...b, ...patch } : b)))
    } else {
      const wardId = patch.wardId ?? 'A'
      const roomNumber = patch.roomNumber ?? '101'
      const bedNumber = patch.bedNumber ?? '1'
      const newBed: Bed = {
        id: `${wardId}-${roomNumber}-${bedNumber}-${crypto.randomUUID().slice(0, 4)}`,
        wardId,
        roomNumber,
        bedNumber,
        patientRef: patch.patientRef ?? '',
        patientName: patch.patientName ?? '',
        admissionDate: patch.admissionDate,
        deviceId: patch.deviceId ?? '',
        camera: patch.camera ?? 'Disconnected',
        recognition: patch.recognition ?? false,
        caregiver: patch.caregiver,
        cameraConsent: patch.cameraConsent ?? false,
        commPreference: patch.commPreference ?? 'Gesture + Manual',
        lastHeartbeat: new Date().toISOString(),
        lastActivity: undefined,
      }
      setBeds((all) => [...all, newBed])
    }
  }

  const updateBed = (id: string, patch: Partial<Bed>) =>
    setBeds((all) => all.map((b) => (b.id === id ? { ...b, ...patch } : b)))

  const removeBed = (id: string) => {
    const hasOpen = requests.some((r) => r.bedId === id && isRequestOpen(r))
    if (hasOpen) return false
    setBeds((all) => all.filter((b) => b.id !== id))
    return true
  }

  const setCamera = (id: string, camera: CameraStatus) => {
    const bed = beds.find((b) => b.id === id)
    setBeds((all) =>
      all.map((b) =>
        b.id === id
          ? {
              ...b,
              camera,
              lastHeartbeat: new Date().toISOString(),
              recognition: camera === 'Connected' || camera === 'Low Light' ? b.recognition : false,
            }
          : b
      )
    )
    if (bed && camera !== 'Connected') {
      pushNotification({
        title: `Device ${camera.toLowerCase()}`,
        message: `${bed.deviceId || 'Camera'} in Ward ${bed.wardId}, Room ${bed.roomNumber} is now "${camera}".`,
        kind: 'device',
        linkTo: '/caregiver/devices',
      })
    }
    if (bed) {
      logEvent({
        action: 'Device Status Changed',
        module: 'Devices',
        description: `${bed.deviceId || bed.id} changed to ${camera}.`,
      })
    }
  }

  const toggleRecognition = (id: string) => {
    const bed = beds.find((b) => b.id === id)
    setBeds((all) => all.map((b) => (b.id === id ? { ...b, recognition: !b.recognition } : b)))
    if (bed) {
      logEvent({
        action: 'Recognition Toggled',
        module: 'Devices',
        description: `${bed.deviceId || bed.id} recognition ${bed.recognition ? 'disabled' : 'enabled'}.`,
      })
    }
  }

  const addHandover = (input: Omit<HandoverNote, 'id' | 'at' | 'openCount' | 'completedCount'>) => {
    const note: HandoverNote = {
      ...input,
      id: `HO-${101 + handovers.length}`,
      at: new Date().toISOString(),
      openCount: requests.filter(isRequestOpen).length,
      completedCount: requests.filter((r) => r.status === 'Completed').length,
    }
    setHandovers((h) => [note, ...h])
    logEvent({
      action: 'Handover Recorded',
      module: 'Handover',
      user: input.author,
      role: 'nurse',
      description: `${input.shift} shift handover note assigned to ${input.assignedCaregiver}.`,
    })
  }

  const markRead = (id: string) =>
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))

  const markAllRead = () =>
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))

  const resetDemoData = async () => {
    const resetReqs = await requestService.reset()
    setRequests(resetReqs)
    setBeds(sampleBeds)
    setHandovers(sampleHandovers)
    setNotifications(sampleNotifications)
    resetAdminData()
  }

  return {
    requests,
    beds,
    handovers,
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    addNote,
    setStatus,
    create,
    saveBed,
    updateBed,
    removeBed,
    setCamera,
    toggleRecognition,
    addHandover,
    markRead,
    markAllRead,
    pushNotification,
    resetDemoData,
  }
}

const Ctx = createContext<ReturnType<typeof useStore> | null>(null)

export const DataProvider = ({ children }: { children: ReactNode }) => (
  <Ctx.Provider value={useStore()}>{children}</Ctx.Provider>
)

export const useData = () => {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
