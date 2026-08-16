import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight, Eye, EyeOff, Mail, Lock, User as UserIcon, Sparkles, CheckCircle2,
  Rocket, Users, Briefcase,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useAuth, type User } from '@/store/auth'
import { AIOrb } from '@/components/ui/ai-orb'
import { cn } from '@/lib/utils'

type RegResp = { access_token: string; user: User }

type Role = 'FOUNDER' | 'MENTOR' | 'INVESTOR'
const ROLES: { id: Role; label: string; description: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'FOUNDER', label: 'Founder', description: 'I’m building a startup.', icon: Rocket },
  { id: 'MENTOR',  label: 'Mentor',  description: 'I help founders win.',     icon: Users },
  { id: 'INVESTOR', label: 'Investor', description: 'I fund early-stage teams.', icon: Briefcase },
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const setAuth = useAuth((s) => s.setAuth)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'FOUNDER' as Role })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [orbState, setOrbState] = useState<'idle' | 'thinking' | 'success'>('idle')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setOrbState('thinking')
    try {
      const { data } = await api.post<RegResp>('/api/auth/register', form)
      setAuth(data.access_token, data.user)
      setOrbState('success')
      setSuccess(true)
      toast.success('Account created!')
      window.setTimeout(() => navigate('/'), 700)
    } catch (err: any) {
      setOrbState('idle')
      toast.error(err?.response?.data?.detail || 'Registration failed')
    } finally {
      window.setTimeout(() => setLoading(false), 500)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-border bg-gradient-to-br from-bg-subtle via-bg to-bg-subtle p-10">
        <div className="aurora" />
        <div className="grid-bg absolute inset-0 opacity-50" />
        <div className="relative z-10 flex items-center gap-2">
          <BrandMark />
          <div>
            <div className="font-semibold leading-none">BizzNova</div>
            <div className="text-xs text-fg-muted">Startup Intelligence</div>
          </div>
        </div>

        <div className="relative z-10 grid place-items-center">
          <AIOrb state={orbState} size={420} label={orbState === 'thinking' ? 'Creating your account…' : 'Welcome to BizzNova'} />
        </div>

        <motion.div
          className="relative z-10 max-w-md"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.32, 0.72, 0, 1] }}
        >
          <h2 className="text-display-3">
            Your startup has an idea.
            <br />
            <span className="text-gradient">BizzNova turns it into something real.</span>
          </h2>
          <p className="mt-3 text-fg-muted">
            Join thousands of founders using intelligence to validate, build, and
            grow with confidence.
          </p>
        </motion.div>
      </aside>

      {/* Form panel */}
      <main className="relative grid place-items-center px-6 py-10">
        <div className="w-full max-w-md">
          {/* Mobile brand */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <BrandMark />
            <div>
              <div className="font-semibold leading-none">BizzNova</div>
              <div className="text-xs text-fg-muted">Startup Intelligence</div>
            </div>
          </div>

          {/* Stepper */}
          <div className="mb-6 flex items-center gap-2">
            {['Your role', 'Account'].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={cn(
                    'h-7 w-7 grid place-items-center rounded-full text-xs font-semibold border transition-colors',
                    i <= step ? 'bg-brand-500 text-white border-brand-500' : 'bg-bg-subtle text-fg-muted border-border',
                  )}
                >
                  {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                </div>
                <span className={cn('text-xs', i === step ? 'text-fg font-medium' : 'text-fg-muted')}>
                  {s}
                </span>
                {i === 0 && <div className="mx-2 h-px w-8 bg-border" />}
              </div>
            ))}
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-subtle/60 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-fg-muted">
            <Sparkles className="h-3 w-3 text-brand-500" />
            Create account
          </div>
          <h1 className="mt-3 text-display-3">Let’s build.</h1>
          <p className="mt-2 text-fg-muted">A few details to get your workspace ready.</p>

          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step-0"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25 }}
                className="mt-8 space-y-3"
              >
                <p className="text-xs uppercase tracking-wider text-fg-muted">Choose how you’ll join</p>
                <div className="grid gap-3">
                  {ROLES.map((r) => {
                    const Icon = r.icon
                    const selected = form.role === r.id
                    return (
                      <motion.button
                        key={r.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setForm((f) => ({ ...f, role: r.id }))}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors',
                          selected
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30 shadow-glow'
                            : 'border-border bg-bg-subtle/40 hover:border-brand-300',
                        )}
                      >
                        <div className={cn(
                          'grid h-10 w-10 place-items-center rounded-xl',
                          selected ? 'bg-brand-500 text-white' : 'bg-bg-muted text-fg-muted',
                        )}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold">{r.label}</div>
                          <div className="text-xs text-fg-muted">{r.description}</div>
                        </div>
                        {selected && <CheckCircle2 className="h-5 w-5 text-brand-500" />}
                      </motion.button>
                    )
                  })}
                </div>
                <Button onClick={() => setStep(1)} className="mt-4 w-full">
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </motion.div>
            )}

            {step === 1 && (
              <motion.form
                key="step-1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25 }}
                onSubmit={onSubmit}
                className="mt-8 space-y-4"
              >
                <Field
                  label="Full name"
                  icon={<UserIcon className="h-4 w-4" />}
                  input={
                    <input
                      required value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      className="w-full bg-transparent outline-none placeholder:text-fg-subtle"
                      placeholder="Ada Lovelace"
                      autoComplete="name"
                    />
                  }
                />
                <Field
                  label="Email"
                  icon={<Mail className="h-4 w-4" />}
                  input={
                    <input
                      type="email" required value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full bg-transparent outline-none placeholder:text-fg-subtle"
                      placeholder="you@startup.com"
                      autoComplete="email"
                    />
                  }
                />
                <Field
                  label="Password"
                  icon={<Lock className="h-4 w-4" />}
                  input={
                    <>
                      <input
                        type={showPwd ? 'text' : 'password'} required minLength={8} value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="w-full bg-transparent outline-none placeholder:text-fg-subtle"
                        placeholder="Min. 8 characters"
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((s) => !s)}
                        className="text-fg-muted hover:text-fg"
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                      >
                        {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </>
                  }
                />

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="text-sm text-fg-muted hover:text-fg"
                  >
                    ← Change role
                  </button>
                  <span className="text-[11px] text-fg-subtle">
                    Joining as <strong className="text-fg">{form.role.toLowerCase()}</strong>
                  </span>
                </div>

                {!success ? (
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? 'Creating…' : 'Create account'} <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <div className="flex items-center justify-center gap-2 rounded-lg bg-success/10 px-4 py-2.5 text-sm font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" /> Account created. Taking you in…
                  </div>
                )}
              </motion.form>
            )}
          </AnimatePresence>

          <p className="mt-6 text-center text-sm text-fg-muted">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-600 hover:underline">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  )
}

function Field({
  label,
  icon,
  input,
}: {
  label: string
  icon: React.ReactNode
  input: React.ReactNode
}) {
  return (
    <div>
      <label className="text-xs font-medium uppercase tracking-wider text-fg-muted">
        {label}
      </label>
      <div
        className={cn(
          'mt-1.5 flex items-center gap-2 rounded-xl border border-border bg-bg-subtle/60 px-3 h-11 text-sm transition-all',
          'focus-within:border-brand-500 focus-within:shadow-glow focus-within:bg-bg',
        )}
      >
        <span className="text-fg-muted">{icon}</span>
        <div className="flex-1">{input}</div>
      </div>
    </div>
  )
}

function BrandMark() {
  return (
    <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-glow">
      <span className="font-bold">B</span>
      <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_2px_rgb(16_185_129/0.6)]" />
    </div>
  )
}
