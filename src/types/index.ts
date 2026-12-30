export type Role = 'patient' | 'nurse' | 'admin'

export type Gesture = 'Assistance' | 'Water' | 'Food' | 'Comfort' | 'Discomfort'
export type GestureClass = Gesture | 'Neutral'

export type Status =
  | 'Pending'
  | 'Acknowledged'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'Invalid'

export type RequestSource = 'Gesture' | 'Manual'

export type CameraStatus =
  | 'Connected'
  | 'Disconnected'
  | 'Low Light'
  | 'Recognition Unavailable'
  | 'Maintenance'

export interface TimelineEvent {
  status: Status | 'Created' | 'Note'
  at: string
  by: string
  detail?: string
}

export interface CareRequest {
  id: string
  bedId: string
  patientRef: string
  wardId: string
  roomNumber: string
  bedNumber: string
  requestType: Gesture
  gestureType: Gesture | null
  source: RequestSource
  confidence: number | null
  status: Status
  createdAt: string
  acknowledgedAt?: string
  inProgressAt?: string
  completedAt?: string
  acknowledgedBy?: string
  note?: string
  followUps?: { text: string; at: string; by: string }[]
  timeline?: TimelineEvent[]
}

export interface Bed {
  id: string
  wardId: string
  roomNumber: string
  bedNumber: string
  patientRef: string
  patientName?: string
  admissionDate?: string
  deviceId: string
  camera: CameraStatus
  recognition: boolean
  caregiver?: string
  cameraConsent?: boolean
  commPreference?: 'Gesture + Manual' | 'Manual Only' | 'Gesture Preferred'
  lastHeartbeat?: string
  lastActivity?: string
}

export interface Ward {
  code: string
  name: string
  rooms: string[]
  description?: string
}

export interface StaffMember {
  id: string
  staffId: string
  name: string
  email: string
  role: 'Caregiver' | 'Administrator'
  ward: string
  active: boolean
  approved: boolean
  rejected?: boolean
  registeredAt: string
}

export interface HandoverNote {
  id: string
  shift: 'Morning' | 'Afternoon' | 'Night'
  previousShift: 'Morning' | 'Afternoon' | 'Night'
  author: string
  assignedCaregiver: string
  text: string
  at: string
  openCount: number
  completedCount: number
}

export interface NotificationItem {
  id: string
  title: string
  message: string
  kind: 'request' | 'device' | 'system' | 'wait'
  at: string
  read: boolean
  linkTo: string
}

export interface AuditEntry {
  id: string
  at: string
  user: string
  role: Role | 'system'
  action: string
  module:
    | 'Requests'
    | 'Patients'
    | 'Wards & Beds'
    | 'Staff'
    | 'Devices'
    | 'Gestures'
    | 'Settings'
    | 'Handover'
    | 'Auth'
  description: string
}

export interface SystemSettings {
  site: string
  threshold: number
  longWaitMinutes: number
  stabilityFrames: number
  duplicateSuppression: boolean
  notificationsEnabled: boolean
  soundAlertVisual: boolean
  compactTables: boolean
  allowManualFallback: boolean
}

export interface AuthUser {
  role: Role
  name: string
  email: string
  staffId?: string
  ward?: string
  bedId?: string
}
