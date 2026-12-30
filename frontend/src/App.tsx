import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import { AdminProvider } from './context/AdminContext'
import { AuthProvider } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'

// Route-level code splitting for fast initial load
const Landing = lazy(() => import('./pages/public/Landing'))
const Info = lazy(() => import('./pages/public/Info'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const Forgot = lazy(() => import('./pages/auth/Forgot'))
const Patient = lazy(() => import('./pages/patient/Patient'))

// Caregiver portal
const Dashboard = lazy(() => import('./pages/caregiver/Dashboard'))
const Requests = lazy(() => import('./pages/caregiver/Requests'))
const GestureStation = lazy(() => import('./pages/caregiver/GestureStation'))
const ManualRequest = lazy(() => import('./pages/caregiver/ManualRequest'))
const GestureGuide = lazy(() => import('./pages/caregiver/GestureGuide'))
const AssignedPatients = lazy(() => import('./pages/caregiver/AssignedPatients'))
const Devices = lazy(() => import('./pages/caregiver/Devices'))
const Notifications = lazy(() => import('./pages/caregiver/Notifications'))
const Handover = lazy(() => import('./pages/caregiver/Handover'))
const Profile = lazy(() => import('./pages/caregiver/Profile'))
const CaregiverSettings = lazy(() => import('./pages/caregiver/Settings'))

// Administrator portal
const Overview = lazy(() => import('./pages/admin/Overview'))
const Patients = lazy(() => import('./pages/admin/Patients'))
const Wards = lazy(() => import('./pages/admin/Wards'))
const Assignments = lazy(() => import('./pages/admin/Assignments'))
const Staff = lazy(() => import('./pages/admin/Staff'))
const Gestures = lazy(() => import('./pages/admin/Gestures'))
const Performance = lazy(() => import('./pages/admin/Performance'))
const Reports = lazy(() => import('./pages/admin/Reports'))
const Audit = lazy(() => import('./pages/admin/Audit'))
const Settings = lazy(() => import('./pages/admin/Settings'))

function RouteLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center p-8 text-sm text-[#667085] dark:text-[#B8AEC9]">
      Loading CareGesture…
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AdminProvider>
            <DataProvider>
              <BrowserRouter>
                <Suspense fallback={<RouteLoader />}>
                  <Routes>
                    {/* Public website */}
                    <Route path="/" element={<Landing />} />
                    <Route path="/about" element={<Landing />} />
                    <Route path="/how-it-works" element={<Landing />} />
                    <Route path="/features" element={<Landing />} />
                    <Route path="/gesture-guide" element={<Landing />} />
                    <Route path="/privacy-safety" element={<Landing />} />
                    <Route path="/caregivers" element={<Landing />} />
                    <Route path="/privacy" element={<Info page="Privacy" />} />
                    <Route path="/terms" element={<Info page="Terms" />} />
                    <Route path="/contact" element={<Info page="Contact" />} />

                    {/* Authentication */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<Forgot />} />

                    {/* Patient interface */}
                    <Route path="/patient" element={<Patient />} />

                    {/* Caregiver portal */}
                    <Route element={<AppLayout />}>
                      <Route path="/caregiver/dashboard" element={<Dashboard />} />
                      <Route path="/caregiver/requests" element={<Requests key="live" />} />
                      <Route path="/caregiver/station" element={<GestureStation />} />
                      <Route path="/caregiver/manual-request" element={<ManualRequest />} />
                      <Route path="/caregiver/gesture-guide" element={<GestureGuide />} />
                      <Route path="/caregiver/patients" element={<AssignedPatients />} />
                      <Route path="/caregiver/devices" element={<Devices />} />
                      <Route path="/caregiver/history" element={<Requests key="history" history />} />
                      <Route path="/caregiver/notifications" element={<Notifications />} />
                      <Route path="/caregiver/handover" element={<Handover />} />
                      <Route path="/caregiver/profile" element={<Profile />} />
                      <Route path="/caregiver/settings" element={<CaregiverSettings />} />
                    </Route>

                    {/* Administrator portal — isolated shell (no caregiver layout leaks) */}
                    <Route element={<AppLayout admin />}>
                      <Route path="/admin/dashboard" element={<Overview />} />
                      <Route path="/admin/patients" element={<Patients />} />
                      <Route path="/admin/wards" element={<Wards />} />
                      <Route path="/admin/assignments" element={<Assignments />} />
                      <Route path="/admin/staff" element={<Staff />} />
                      <Route path="/admin/gestures" element={<Gestures />} />
                      <Route path="/admin/requests" element={<Requests key="admin-requests" adminView />} />
                      <Route path="/admin/devices" element={<Devices adminView />} />
                      <Route path="/admin/ml-performance" element={<Performance />} />
                      <Route path="/admin/reports" element={<Reports />} />
                      <Route path="/admin/audit-logs" element={<Audit />} />
                      <Route path="/admin/notifications" element={<Notifications adminView />} />
                      <Route path="/admin/settings" element={<Settings />} />
                      <Route path="/admin/profile" element={<Profile adminView />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </DataProvider>
          </AdminProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
