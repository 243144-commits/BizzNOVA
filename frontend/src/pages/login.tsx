import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Eye, EyeOff, Mail, Lock, Sparkles, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useAuth, type User } from '@/store/auth'
import { AIOrb } from '@/components/ui/ai-orb'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'
import { cn } from '@/lib/utils'

type LoginResp = { access_token: string; user: User }
type Stage = 'idle' | 'loading' | 'success'

const STAGES: { key: string; label: string }[] = [
  { key: 's1', label: 'Verifying credentials…' },
  { key: 's2', label: 'Connecting to BizzNova…' },
  { key: 's3', label: 'Loading your workspace…' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuth((s) => s.setAuth)
  const [email, setEmail] = useState('founder@demo.com')
  const [password, setPassword] = useState('Demo@1234')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [stage, setStage] = useState(0)
  const [success, setSuccess] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setStage(0)
    const timers: number[] = []
    timers.push(window.setTimeout(() => setStage(1), 350))
    timers.push(window.setTimeout(() => setStage(2), 800))
    try {
      const { data } = await api.post<LoginResp>('/api/auth/login/json', { email, password })
      setAuth(data.access_token, data.user)
      setSuccess(true)
      toast.success('Welcome back!')
      window.setTimeout(() => navigate('/'), 600)
    } catch (err: any) {
      timers.forEach((t) => clearTimeout(t))
      toast.error(err?.response?.data?.detail || 'Login failed')
    } finally {
      timers.forEach((t) => clearTimeout(t))
      window.setTimeout(() => setLoading(false), 600)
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
          <AIOrb
            state={loading ? 'analyzing' : success ? 'success' : 'idle'}
            size={420}
            label={loading ? STAGES[stage]?.label : 'BizzNova Intelligence'}
          />
        </div>

        <motion.div
          className="relative z-10 max-w-md"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.32, 0.72, 0, 1] }}
        >
          <h2 className="text-display-3">
            Welcome back, <span className="text-gradient">founder.</span>
          </h2>
          <p className="mt-3 text-fg-muted">
            Sign in to pick up exactly where you left off — your idea, your
            market, your roadmap, all waiting for you.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-fg-muted">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-500" />
              AI-powered idea, market and competitor analysis
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-500" />
              Roadmap, tasks, and execution in one place
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-500" />
              Connect with mentors, investors, and other founders
            </li>
          </ul>
        </motion.div>
      </aside>

      {/* Form panel */}
      <main className="relative grid place-items-center px-6 py-10">
        <div className="absolute inset-0 grid-bg opacity-30 lg:hidden" aria-hidden />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.32, 0.72, 0, 1] }}
          className="w-full max-w-md"
        >
          {/* Mobile brand */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <BrandMark />
            <div>
              <div className="font-semibold leading-none">BizzNova</div>
              <div className="text-xs text-fg-muted">Startup Intelligence</div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-subtle/60 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-fg-muted">
            <Sparkles className="h-3 w-3 text-brand-500" />
            Sign in
          </div>
          <h1 className="mt-3 text-display-3">Build what matters.</h1>
          <p className="mt-2 text-fg-muted">Welcome back. Let’s keep moving.</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <Field
              label="Email"
              icon={<Mail className="h-4 w-4" />}
              input={
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent outline-none placeholder:text-fg-subtle"
                    placeholder="••••••••"
                    autoComplete="current-password"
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

            <div className="flex items-center justify-between text-xs">
              <button type="button" className="text-fg-muted hover:text-fg">
                Forgot password?
              </button>
              <span className="text-fg-subtle">Demo: founder@demo.com / Demo@1234</span>
            </div>

            <AnimatePresence mode="wait">
              {!success ? (
                <motion.div
                  key="signin"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Connecting…
                      </span>
                    ) : (
                      <>
                        Sign in <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="ok"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25, ease: [0.34, 1.56, 0.64, 1] }}
                  className="flex items-center justify-center gap-2 rounded-lg bg-success/10 px-4 py-2.5 text-sm font-medium text-success"
                >
                  <CheckCircle2 className="h-4 w-4" /> Signed in. Loading workspace…
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-3">
              <InteractiveHoverButton
                text="Demo Founder"
                onClick={() => { setEmail('founder@demo.com'); setPassword('Demo@1234') }}
                className="border border-border bg-bg-subtle text-fg"
              />
              <InteractiveHoverButton
                text="Demo Mentor"
                onClick={() => { setEmail('mentor@demo.com'); setPassword('Demo@1234') }}
                className="border border-border bg-bg-subtle text-fg"
              />
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-fg-muted">
            No account?{' '}
            <Link to="/register" className="text-brand-600 hover:underline">
              Create one
            </Link>
          </p>
        </motion.div>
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
