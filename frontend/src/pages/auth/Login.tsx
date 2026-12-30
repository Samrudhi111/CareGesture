import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Eye, EyeOff, ShieldAlert } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import BrandLogo from '../../components/common/BrandLogo'
import HandIllustration from '../../components/gestures/HandIllustration'
import { useAdmin } from '../../context/AdminContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { Role } from '../../types'

const schema = z.object({
  role: z.enum(['patient', 'nurse', 'admin']),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type FormValues = z.infer<typeof schema>

const presets: { role: Role; label: string; name: string; email: string; desc: string }[] = [
  { role: 'patient', label: 'Patient', name: 'Aarav Sharma', email: 'pt101@caregesture.demo', desc: 'Simple bedside interface' },
  { role: 'nurse', label: 'Caregiver', name: 'Priya Nair', email: 'priya.nair@caregesture.demo', desc: 'Requests, station & handover' },
  { role: 'admin', label: 'Administrator', name: 'Dr. Kavita Rao', email: 'kavita.rao@caregesture.demo', desc: 'Full hospital operations' },
]

export default function Login() {
  const { login } = useAuth()
  const { logEvent } = useAdmin()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'nurse', email: '', password: '' },
  })

  const selectedRole = watch('role')

  const completeLogin = (values: FormValues) => {
    const preset = presets.find((p) => p.role === values.role)!
    const displayName =
      values.email.toLowerCase() === preset.email
        ? preset.name
        : values.email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

    login({
      role: values.role,
      name: displayName,
      email: values.email,
      staffId: values.role === 'admin' ? 'CG-A001' : values.role === 'nurse' ? 'CG-N101' : undefined,
      ward: values.role === 'patient' ? 'A' : values.role === 'nurse' ? 'A' : 'A',
      bedId: values.role === 'patient' ? 'A-101-1' : undefined,
    })

    logEvent({
      action: 'Demo Sign-In',
      module: 'Auth',
      user: displayName,
      role: values.role,
      description: `Entered ${values.role} portal in prototype demo mode.`,
    })
    notify(`Signed in as ${displayName} (${preset.label} demo).`)
    navigate(
      values.role === 'patient'
        ? '/patient'
        : values.role === 'admin'
        ? '/admin/dashboard'
        : '/caregiver/dashboard'
    )
  }

  const fillPreset = (p: (typeof presets)[number]) => {
    setValue('role', p.role, { shouldValidate: true })
    setValue('email', p.email, { shouldValidate: true })
    setValue('password', 'DemoPass123!', { shouldValidate: true })
  }

  return (
    <div className="min-h-screen bg-[#F8F7FA] dark:bg-[#16131E]">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/">
            <BrandLogo size="md" subtitle="Patient Communication" />
          </Link>
          <Link to="/" className="btn">
            <ArrowLeft size={15} /> Back to Home
          </Link>
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-[#E4DDE9] bg-white shadow-elevated dark:border-[#3B334D] dark:bg-[#211C2C] md:grid-cols-12">
          {/* Brand side panel */}
          <div className="flex flex-col justify-between bg-[#514267] p-8 text-white dark:bg-[#2A2238] md:col-span-5">
            <div className="space-y-4">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <ShieldAlert size={13} /> Prototype / Demo Authentication
              </p>
              <h1 className="text-2xl font-bold text-white">Welcome back to CareGesture</h1>
              <p className="text-sm leading-relaxed text-[#EDE7F4]/85">
                Choose a role to preview the Patient, Caregiver, or Administrator experience. No real backend authentication is connected in this demo.
              </p>
            </div>

            <div className="my-8 flex items-center justify-center gap-3">
              <HandIllustration gesture="Assistance" className="h-20 w-20 rounded-full bg-white/95 p-1" />
              <HandIllustration gesture="Water" className="h-20 w-20 rounded-full bg-white/95 p-1" />
              <HandIllustration gesture="Comfort" className="h-20 w-20 rounded-full bg-white/95 p-1" />
            </div>

            <p className="text-xs text-[#EDE7F4]/75">
              For non-emergency communication demonstrations only. Always use conventional nurse-call buttons for emergencies.
            </p>
          </div>

          {/* Form panel */}
          <div className="p-6 sm:p-8 md:col-span-7">
            <h2 className="text-xl font-bold">Sign in</h2>
            <p className="mt-1 text-sm text-[#667085] dark:text-[#B8AEC9]">
              Quick-fill a demo profile or enter any valid email and 8+ character password.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {presets.map((p) => (
                <button
                  key={p.role}
                  type="button"
                  onClick={() => fillPreset(p)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    selectedRole === p.role
                      ? 'border-[#514267] bg-[#EDE7F4] text-[#514267] dark:border-[#9B87B8] dark:bg-[#312844] dark:text-white'
                      : 'border-[#E4DDE9] hover:border-[#9B87B8] dark:border-[#3B334D]'
                  }`}
                >
                  <span className="block text-xs font-bold">{p.label}</span>
                  <span className="mt-0.5 block text-[11px] opacity-80">{p.desc}</span>
                </button>
              ))}
            </div>

            <form noValidate onSubmit={handleSubmit(completeLogin)} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-role" className="label">
                  Portal Role
                </label>
                <select id="login-role" {...register('role')} className="input">
                  <option value="patient">Patient Interface</option>
                  <option value="nurse">Caregiver Portal</option>
                  <option value="admin">Administrator Portal</option>
                </select>
              </div>

              <div>
                <label htmlFor="login-email" className="label">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="name@hospital.org"
                  {...register('email')}
                  className="input"
                />
                {errors.email && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-300">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="label">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 8 characters"
                    {...register('password')}
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#667085] hover:text-[#514267]"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-300">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <Link to="/forgot-password" className="font-medium text-[#514267] hover:underline dark:text-[#EDE7F4]">
                  Forgot password?
                </Link>
                <Link to="/register" className="font-medium text-[#514267] hover:underline dark:text-[#EDE7F4]">
                  Request staff account
                </Link>
              </div>

              <button type="submit" className="btn-p w-full !py-2.5">
                Sign in to Demo Workspace
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
