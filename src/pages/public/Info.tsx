import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, MapPin, ShieldCheck } from 'lucide-react'
import BrandLogo from '../../components/common/BrandLogo'

const content = {
  Privacy: {
    title: 'Privacy Policy',
    subtitle: 'Prototype privacy overview (non-production)',
    sections: [
      {
        heading: 'No real video recording or storage',
        body: 'This frontend prototype simulates gesture requests entirely in the browser. It does not connect to a webcam, record video, transmit images, or store biometric data.',
      },
      {
        heading: 'Local demo data only',
        body: 'Changes you make during a demonstration (requests, notes, staff approvals, bed records) are saved locally in your browser via localStorage so you can explore workflows across refreshes. All names and identifiers are fictional.',
      },
      {
        heading: 'Future deployment expectations',
        body: 'Any real clinical pilot would require informed patient consent, minimal data retention, on-device or edge landmark processing without raw video storage, secure authentication, and institutional privacy review.',
      },
    ],
  },
  Terms: {
    title: 'Terms & Conditions',
    subtitle: 'Usage scope and safety disclaimer',
    sections: [
      {
        heading: 'Basic, non-emergency communication only',
        body: 'CareGesture is a project prototype intended for everyday non-urgent needs such as water, food, comfort, or general assistance.',
      },
      {
        heading: 'Not a medical device',
        body: 'CareGesture is not a clinically validated medical device, diagnostic tool, or clinical decision-support system, and must never replace conventional nurse-call or emergency response systems.',
      },
      {
        heading: 'Simulated demonstration environment',
        body: 'Authentication, device telemetry, ML metrics, and notifications shown in this version represent simulated frontend workflows.',
      },
    ],
  },
  Contact: {
    title: 'Contact',
    subtitle: 'Project inquiries and feedback',
    sections: [
      {
        heading: 'CareGesture Project Team',
        body: 'This application is a healthcare communication UI prototype. Add your institution or team contact details before publishing externally.',
      },
    ],
  },
}

export default function Info({ page }: { page: keyof typeof content }) {
  const data = content[page]
  return (
    <div className="min-h-screen bg-[#F8F7FA] dark:bg-[#16131E]">
      <header className="border-b border-[#E4DDE9] bg-white dark:border-[#3B334D] dark:bg-[#211C2C]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <Link to="/" className="btn">
            <ArrowLeft size={15} /> Back to Home
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="card space-y-6 p-6 sm:p-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">Documentation</p>
            <h1 className="mt-1 text-3xl font-bold">{data.title}</h1>
            <p className="mt-1 text-sm text-[#667085] dark:text-[#B8AEC9]">{data.subtitle}</p>
          </div>

          <div className="space-y-5">
            {data.sections.map((s) => (
              <section key={s.heading} className="space-y-1.5 border-t border-[#E4DDE9] pt-5 dark:border-[#3B334D]">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <ShieldCheck size={16} className="text-[#514267] dark:text-[#9B87B8]" />
                  {s.heading}
                </h2>
                <p className="text-sm leading-relaxed text-[#667085] dark:text-[#B8AEC9]">{s.body}</p>
              </section>
            ))}
          </div>

          {page === 'Contact' && (
            <div className="grid gap-3 rounded-xl border border-[#E4DDE9] bg-[#F8F7FA] p-4 text-sm dark:border-[#3B334D] dark:bg-[#1B1726] sm:grid-cols-2">
              <div className="flex items-center gap-2.5">
                <Mail size={16} className="text-[#514267] dark:text-[#9B87B8]" />
                <span>team@caregesture.demo (placeholder)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin size={16} className="text-[#514267] dark:text-[#9B87B8]" />
                <span>Healthcare Communication Prototype Lab</span>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
