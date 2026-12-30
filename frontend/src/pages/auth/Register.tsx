import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import BrandLogo from '../../components/common/BrandLogo'
import { useAdmin } from '../../context/AdminContext'
import { useToast } from '../../context/ToastContext'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid work email'),
  role: z.enum(['Caregiver', 'Administrator']),
  ward: z.string().min(1, 'Select a ward'),
  password: z.string().min(8, 'Use at least 8 characters'),
})

type FormValues = z.infer<typeof schema>

export default function Register() {
  const { wards, staff, setStaff, logEvent } = useAdmin()
  const { notify } = useToast()
  const [submitted, setSubmitted] = useState(false)
  const [dupError, setDupError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'Caregiver', ward: wards[0]?.code ?? 'A' },
  })

  const onSubmit = (v: FormValues) => {
    setDupError('')
    if (staff.some((s) => s.email.toLowerCase() === v.email.toLowerCase())) {
      setDupError('An account or pending request with this email already exists.')
      return
    }
    const nextNum = 110 + staff.length + 1
    setStaff((prev) => [
      {
        id: `st-${crypto.randomUUID().slice(0, 6)}`,
        staffId: v.role === 'Administrator' ? `CG-A${nextNum}` : `CG-N${nextNum}`,
        name: v.name,
        email: v.email,
        role: v.role,
        ward: v.ward,
        active: false,
        approved: false,
        registeredAt: new Date().toISOString(),
      },
      ...prev,
    ])
    logEvent({
      action: 'Staff Registration Requested',
      module: 'Staff',
      user: v.name,
      role: v.role === 'Administrator' ? 'admin' : 'nurse',
      description: `Registration submitted for ${v.role} in Ward ${v.ward}.`,
    })
    notify('Registration submitted for administrator approval.')
    setSubmitted(true)
    reset()
  }

  return (
    <div className="min-h-screen bg-[#F8F7FA] px-4 py-10 dark:bg-[#16131E]">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <Link to="/login" className="btn">
            <ArrowLeft size={15} /> Back to Login
          </Link>
        </div>

        <div className="card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9B87B8]">Prototype Onboarding</p>
          <h1 className="mt-1 text-2xl font-bold">Request a Staff Account</h1>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#B8AEC9]">
            Submitted requests appear inside the Administrator Portal for approval.
          </p>

          {submitted && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#CFE1DD] bg-[#E8F1EF] p-4 text-sm text-[#255D54] dark:border-[#2F524C] dark:bg-[#1E3431] dark:text-[#9AD3C8]"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              <span>Your demo registration was submitted and is awaiting administrator review in the Staff Directory.</span>
            </div>
          )}

          {dupError && (
            <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {dupError}
            </p>
          )}

          <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reg-name" className="label">Full Name</label>
              <input id="reg-name" {...register('name')} className="input" placeholder="e.g., Arjun Deshmukh" />
              {errors.name && <p role="alert" className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="label">Work Email</label>
              <input id="reg-email" type="email" {...register('email')} className="input" placeholder="name@hospital.org" />
              {errors.email && <p role="alert" className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-role" className="label">Requested Role</label>
                <select id="reg-role" {...register('role')} className="input">
                  <option value="Caregiver">Caregiver</option>
                  <option value="Administrator">Administrator</option>
                </select>
              </div>
              <div>
                <label htmlFor="reg-ward" className="label">Preferred Ward</label>
                <select id="reg-ward" {...register('ward')} className="input">
                  {wards.map((w) => (
                    <option key={w.code} value={w.code}>
                      Ward {w.code} — {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="label">Password (demo only, not stored)</label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  className="input pr-10"
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#667085]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && <p role="alert" className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn-p w-full !py-2.5">
              Submit Registration Request
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
