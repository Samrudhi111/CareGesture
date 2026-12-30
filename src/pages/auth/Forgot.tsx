import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import BrandLogo from '../../components/common/BrandLogo'

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
})

export default function Forgot() {
  const [done, setDone] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  return (
    <div className="min-h-screen bg-[#F8F7FA] px-4 py-10 dark:bg-[#16131E]">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <Link to="/login" className="btn">
            <ArrowLeft size={15} /> Back to Login
          </Link>
        </div>

        <form noValidate onSubmit={handleSubmit(() => setDone(true))} className="card space-y-4 p-6 sm:p-8">
          <h1 className="text-2xl font-bold">Reset Password</h1>
          <p className="text-sm text-[#667085] dark:text-[#B8AEC9]">
            Enter your registered email address to request a password reset link.
          </p>

          <div>
            <label htmlFor="forgot-email" className="label">Work Email</label>
            <input id="forgot-email" type="email" {...register('email')} className="input" placeholder="name@hospital.org" />
            {errors.email && <p role="alert" className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <button type="submit" className="btn-p w-full">
            Request Reset Link
          </button>

          {done && (
            <div role="status" className="flex items-start gap-2 rounded-xl border border-[#DDD3EA] bg-[#EDE7F4] p-3 text-xs text-[#514267] dark:border-[#4C3E66] dark:bg-[#312844] dark:text-[#EDE7F4]">
              <Info size={16} className="mt-0.5 shrink-0" />
              <span>Demo mode only: no backend email service is connected, so no email was actually sent.</span>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
