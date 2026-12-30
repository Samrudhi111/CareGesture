import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Camera,
  CheckCircle2,
  ClipboardList,
  Hand,
  HeartHandshake,
  History,
  Lock,
  Menu,
  MonitorSmartphone,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import caregiverStation from '../../assets/caregiver-station.jpg'
import heroPatient from '../../assets/hero-patient.jpg'
import BrandLogo from '../../components/common/BrandLogo'
import { PillBadge } from '../../components/common/StatusBadge'
import HandIllustration from '../../components/gestures/HandIllustration'
import { gestureDefinitions } from '../../data/gestures'

const navLinks = [
  { to: '/', id: 'top', label: 'Home' },
  { to: '/about', id: 'about', label: 'About' },
  { to: '/how-it-works', id: 'how-it-works', label: 'How It Works' },
  { to: '/features', id: 'features', label: 'Features' },
  { to: '/gesture-guide', id: 'gesture-guide', label: 'Gesture Guide' },
  { to: '/privacy-safety', id: 'privacy-safety', label: 'Privacy & Safety' },
  { to: '/contact', id: '', label: 'Contact' },
]

const howSteps = [
  {
    step: '01',
    title: 'Patient performs a hand gesture',
    desc: 'A simple, low-effort single-hand pose communicates an everyday need such as water, food, or comfort.',
    icon: Hand,
  },
  {
    step: '02',
    title: 'Webcam captures movement',
    desc: 'A bedside camera is designed to observe the hand pose without requiring the patient to hold a device.',
    icon: Camera,
  },
  {
    step: '03',
    title: 'Gesture recognition identifies need',
    desc: 'In the planned ML pipeline, frames are classified with confidence and stability checks plus a Neutral state.',
    icon: Activity,
  },
  {
    step: '04',
    title: 'Caregiver responds promptly',
    desc: 'The request appears in the caregiver workspace for acknowledgement, follow-up, and status tracking.',
    icon: CheckCircle2,
  },
]

const features = [
  { title: 'Gesture-Based Communication', desc: 'Five intuitive hand poses plus a Neutral resting state.', icon: Hand },
  { title: 'Patient-Friendly Interface', desc: 'Large buttons, plain language, and accessibility toggles.', icon: HeartHandshake },
  { title: 'Caregiver Request Management', desc: 'Structured Pending to Completed workflow with notes.', icon: ClipboardList },
  { title: 'Manual Request Options', desc: 'Accessible fallback when recognition is unavailable.', icon: CheckCircle2 },
  { title: 'Camera & Device Monitoring', desc: 'Track connected, low-light, and offline bedside units.', icon: MonitorSmartphone },
  { title: 'Request History', desc: 'Searchable, filterable logs with CSV export support.', icon: History },
  { title: 'Notifications', desc: 'Alerts for new requests, long waits, and device states.', icon: Bell },
  { title: 'Reports & Analytics', desc: 'Charts by category, status, ward, and request source.', icon: BarChart3 },
  { title: 'Role-Based Access', desc: 'Separate experiences for patients, caregivers, and admins.', icon: Users },
  { title: 'Privacy-Conscious Design', desc: 'Consent-first flow with no continuous video storage.', icon: Lock },
]

const safetyPoints = [
  { title: 'Patient Consent', desc: 'Camera use should only begin after informed patient or guardian consent.' },
  { title: 'Purpose of Camera Usage', desc: 'Intended strictly for recognizing non-emergency communication gestures.' },
  { title: 'Privacy-Conscious Operation', desc: 'Prototype stores no video frames and avoids exposing camera views in admin dashboards.' },
  { title: 'Limited Information', desc: 'Uses minimal fictional identifiers (ID, ward, room, bed) instead of full medical records.' },
  { title: 'Secure Staff Access', desc: 'Role-separated interfaces model caregiver vs. administrator permissions (demo auth in stage 1).' },
  { title: 'Non-Emergency Nature', desc: 'CareGesture never replaces conventional nurse-call buttons or emergency response systems.' },
]

export default function Landing() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const key = pathname.replace('/', '')
    if (!key) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const el = document.getElementById(key)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [pathname])

  return (
    <div className="min-h-screen bg-[#F8F7FA] text-[#344054] dark:bg-[#16131E] dark:text-[#F2EFF7]">
      {/* Sticky Public Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E4DDE9] bg-white/95 backdrop-blur dark:border-[#3B334D] dark:bg-[#211C2C]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" subtitle="Patient Communication" />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#667085] hover:bg-[#EDE7F4] hover:text-[#514267] dark:text-[#B8AEC9] dark:hover:bg-[#312844] dark:hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <Link to="/login" className="btn">
              Login
            </Link>
            <Link to="/register" className="btn-p">
              Get Started <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="rounded-lg border border-[#E4DDE9] p-2 text-[#344054] dark:border-[#3B334D] dark:text-[#F2EFF7] lg:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="border-t border-[#E4DDE9] bg-white px-4 pb-5 pt-3 dark:border-[#3B334D] dark:bg-[#211C2C] lg:hidden">
            <div className="grid gap-1">
              {navLinks.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#344054] hover:bg-[#EDE7F4] dark:text-[#F2EFF7] dark:hover:bg-[#312844]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#E4DDE9] pt-3 dark:border-[#3B334D]">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn">
                Login
              </Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-p">
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="top" className="border-b border-[#E4DDE9] bg-white dark:border-[#3B334D] dark:bg-[#1B1726]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <PillBadge tone="mint">
                <ShieldCheck size={13} /> Non-emergency communication prototype
              </PillBadge>
              <PillBadge tone="lavender">Sample demo mode</PillBadge>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#344054] dark:text-white sm:text-5xl">
              Every Gesture Matters. Every Patient Deserves to Be Heard.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#667085] dark:text-[#B8AEC9] sm:text-lg">
              CareGesture helps patients communicate their everyday needs through simple hand gestures, allowing caregivers to understand requests and respond more efficiently.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/login" className="btn-p !px-6 !py-3 !text-base">
                Open Demo Portal <ArrowRight size={17} />
              </Link>
              <Link to="/how-it-works" className="btn !px-5 !py-3 !text-base">
                See How It Works
              </Link>
            </div>

            <div className="flex flex-wrap gap-6 border-t border-[#E4DDE9] pt-5 text-xs text-[#667085] dark:border-[#3B334D] dark:text-[#B8AEC9]">
              <span><b className="text-[#344054] dark:text-white">5 Gestures</b> + Neutral state</span>
              <span><b className="text-[#344054] dark:text-white">3 Portals</b> Patient · Caregiver · Admin</span>
              <span><b className="text-[#344054] dark:text-white">Manual Fallback</b> Always available</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#DDD3EA] bg-[#F4F0F8] shadow-elevated dark:border-[#3B334D] dark:bg-[#211C2C]">
              <img
                src={heroPatient}
                alt="Calm hospital room with a patient raising an open hand toward a bedside webcam"
                className="aspect-[16/10] w-full object-cover object-center"
              />
              {/* Subtle floating hand-pose cue strip */}
              <div className="flex items-center justify-between gap-4 border-t border-[#E4DDE9] bg-white/95 px-5 py-3.5 backdrop-blur dark:border-[#3B334D] dark:bg-[#211C2C]/95">
                <div className="flex items-center gap-3">
                  <HandIllustration gesture="Assistance" className="h-12 w-12 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#9B87B8]">
                      Concept Preview
                    </p>
                    <p className="text-sm font-semibold text-[#344054] dark:text-white">
                      Open palm gesture → Assistance request
                    </p>
                  </div>
                </div>
                <span className="hidden rounded-full bg-[#E8F1EF] px-3 py-1 text-xs font-semibold text-[#255D54] dark:bg-[#1E3431] dark:text-[#9AD3C8] sm:inline-block">
                  6 bedside gestures
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6 lg:px-8">
        {/* About */}
        <section id="about" className="scroll-mt-20 grid items-center gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">About CareGesture</p>
            <h2 className="text-3xl font-bold tracking-tight">Calm, dignified bedside communication</h2>
          </div>
          <p className="text-base leading-relaxed text-[#667085] dark:text-[#B8AEC9] md:col-span-7">
            Patients recovering in hospital beds often face difficulty speaking or reaching standard controls. CareGesture is a human-centered software prototype that pairs intuitive single-hand communication with an organized caregiver and administrator workflow — keeping everyday requests clear, respectful, and backed by simple manual alternatives.
          </p>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="scroll-mt-20 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">How It Works</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">From a simple hand pose to caregiver response</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {howSteps.map(({ step, title, desc, icon: Icon }) => (
              <article key={step} className="card flex flex-col gap-3 hover:-translate-y-0.5 hover:border-[#9B87B8]">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EDE7F4] text-[#514267] dark:bg-[#312844] dark:text-[#EDE7F4]">
                    <Icon size={20} />
                  </span>
                  <span className="font-mono text-sm font-bold text-[#9B87B8]">{step}</span>
                </div>
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-[#667085] dark:text-[#B8AEC9]">{desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Patient Webcam Gesture Guide Preview */}
        <section id="gesture-guide" className="scroll-mt-20 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">Gesture Guide</p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">Simple, low-effort one-handed gestures</h2>
              <p className="mt-2 text-sm text-[#667085] dark:text-[#B8AEC9]">
                Clear bedside webcam hand poses designed for everyday patient communication, plus a relaxed Neutral state to prevent accidental requests.
              </p>
            </div>
            <Link to="/login" className="btn-soft">
              Try Patient Interface <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gestureDefinitions.map((g, idx) => {
              const displayLabel =
                g.id === 'Comfort'
                  ? `Comfort ("I'm okay")`
                  : g.id === 'Neutral'
                  ? 'Neutral (No Request)'
                  : g.label
              return (
                <article
                  key={g.id}
                  className="card flex flex-col overflow-hidden !p-0 hover:border-[#9B87B8]"
                >
                  <div className="relative bg-[#F4F0F8] dark:bg-[#1B1726]">
                    <img
                      src={g.image}
                      alt={g.imageAlt}
                      className="aspect-[16/10] w-full object-cover object-center"
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#1E3D43]/90 px-3 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-sm">
                      <span className="text-[#9AD3C8]">{idx + 1}.</span> {displayLabel.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center gap-3">
                      <HandIllustration gesture={g.id} className="h-12 w-12 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold">{g.poseName}</h3>
                          <PillBadge tone={g.isRequest ? 'lavender' : 'mint'}>
                            {g.isRequest ? 'Request' : 'Idle state'}
                          </PillBadge>
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-[#514267] dark:text-[#EDE7F4]">
                          “{g.patientNeed}”
                        </p>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-[#667085] dark:text-[#B8AEC9]">
                      {g.shortDescription}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>

          <p className="rounded-xl border border-[#DDD3EA] bg-[#F4F0F8] px-4 py-3 text-xs text-[#667085] dark:border-[#3B334D] dark:bg-[#211C2C] dark:text-[#B8AEC9]">
            <b>Design note:</b> These gestures are initial communication concepts, not official sign-language signs or clinically validated signals. Final gesture mappings should be configurable and tested with representative users before real-world deployment.
          </p>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">Platform Features</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">Designed for patients, caregivers, and administrators</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {features.map(({ title, desc, icon: Icon }) => (
              <div key={title} className="card space-y-2.5 !p-4">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E8F1EF] text-[#255D54] dark:bg-[#1E3431] dark:text-[#9AD3C8]">
                  <Icon size={18} />
                </span>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="text-xs leading-relaxed text-[#667085] dark:text-[#B8AEC9]">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Caregiver Experience Preview */}
        <section className="grid items-center gap-8 rounded-3xl border border-[#E4DDE9] bg-white p-6 shadow-card dark:border-[#3B334D] dark:bg-[#211C2C] sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <PillBadge tone="lavender">Caregiver & Admin Portals</PillBadge>
            <h2 className="text-3xl font-bold tracking-tight">Structured operational oversight without clutter</h2>
            <p className="text-sm leading-relaxed text-[#667085] dark:text-[#B8AEC9]">
              Caregivers monitor live requests, waiting durations, bedside device health, and shift handovers from one unified workspace. Administrators manage wards, beds, staff approvals, gesture settings, reports, and audit logs.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link to="/login" className="btn-p">
                Explore Caregiver Portal
              </Link>
              <Link to="/register" className="btn">
                Request Staff Access
              </Link>
            </div>
          </div>
          <div className="lg:col-span-7">
            <img
              src={caregiverStation}
              alt="A nurse calmly working at a modern hospital nursing station monitor"
              className="aspect-[4/3] w-full rounded-2xl border border-[#E4DDE9] object-cover dark:border-[#3B334D]"
            />
          </div>
        </section>

        {/* Privacy & Safety */}
        <section id="privacy-safety" className="scroll-mt-20 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">Privacy & Safety</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">Trustworthy, transparent, and non-emergency by design</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {safetyPoints.map((pt) => (
              <div key={pt.title} className="card space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck size={16} className="text-[#255D54] dark:text-[#9AD3C8]" />
                  {pt.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#667085] dark:text-[#B8AEC9]">{pt.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E4DDE9] bg-white dark:border-[#3B334D] dark:bg-[#1B1726]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo size="sm" subtitle="Non-emergency communication prototype" />
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-[#667085] dark:text-[#B8AEC9]">
            <Link to="/about" className="hover:text-[#514267] dark:hover:text-white">About</Link>
            <Link to="/features" className="hover:text-[#514267] dark:hover:text-white">Features</Link>
            <Link to="/privacy" className="hover:text-[#514267] dark:hover:text-white">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-[#514267] dark:hover:text-white">Terms & Conditions</Link>
            <Link to="/contact" className="hover:text-[#514267] dark:hover:text-white">Contact</Link>
            <Link to="/login" className="font-semibold text-[#514267] hover:underline dark:text-[#EDE7F4]">Login</Link>
          </div>
          <p className="text-xs text-[#98A2B3]">© 2026 CareGesture</p>
        </div>
      </footer>
    </div>
  )
}
