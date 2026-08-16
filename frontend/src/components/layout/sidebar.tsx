import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Lightbulb, Target, Users, Briefcase, FileText,
  Trophy, Settings, ShieldCheck, Search, Rocket,
  Bell, Sparkles, CheckSquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/store/auth'

type Item = { to: string; label: string; icon: React.ComponentType<{ className?: string }>; end?: boolean }
type Group = { label: string; items: Item[] }

const GROUPS: Group[] = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Build',
    items: [
      { to: '/idea', label: 'Idea', icon: Lightbulb },
      { to: '/market', label: 'Market', icon: Target },
      { to: '/competitors', label: 'Competitors', icon: Users },
      { to: '/business-model', label: 'Business Model', icon: Briefcase },
      { to: '/roadmap', label: 'Roadmap', icon: FileText },
      { to: '/tasks', label: 'Tasks', icon: CheckSquare },
    ],
  },
  {
    label: 'Grow',
    items: [
      { to: '/growth', label: 'Growth', icon: TrendingUp },
      { to: '/radar', label: 'Opportunity & Risk', icon: Radar },
      { to: '/failure', label: 'Failure Diagnosis', icon: Sparkles },
    ],
  },
  {
    label: 'Capital',
    items: [
      { to: '/funding', label: 'Funding', icon: Wallet },
      { to: '/legal', label: 'Legal', icon: FileText },
    ],
  },
  {
    label: 'Network',
    items: [
      { to: '/team', label: 'Team & Mentors', icon: Users },
      { to: '/network', label: 'Network', icon: Network },
      { to: '/competitions', label: 'Competitions', icon: Trophy },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

// Local icons (no BarChart3 / Wallet reuse confusion)
function TrendingUp({ className }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l6-6 4 4 8-8" /><path d="M14 7h7v7" /></svg>
}
function Wallet({ className }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h13a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" /><path d="M16 13h2" /><path d="M3 7l3-3h11" /></svg>
}
function Radar({ className }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" /><path d="M12 12L5 5" /><path d="m12 12 5-3" /><circle cx="12" cy="12" r="2" /></svg>
}
function Network({ className }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="5" cy="6" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="12" cy="18" r="2" /><path d="M5 8v3a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4V8" /></svg>
}

export function Sidebar() {
  const { user } = useAuth()
  const location = useLocation()

  return (
    <aside className="hidden md:flex md:w-64 lg:w-72 flex-col border-r border-border bg-bg-subtle/40">
      <div className="px-5 py-5 flex items-center gap-2 border-b border-border">
        <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-glow">
          <span className="font-bold">B</span>
          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_2px_rgb(16_185_129/0.6)]" />
        </div>
        <div>
          <div className="font-semibold leading-none">BizzNova</div>
          <div className="text-xs text-fg-muted">Startup Intelligence</div>
        </div>
      </div>

      <div className="px-3 py-3 border-b border-border">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-bg px-3 h-9 text-sm text-fg-muted transition-colors focus-within:border-brand-500 focus-within:shadow-glow">
          <Search className="h-4 w-4" />
          <input
            placeholder="Search startups, mentors, tasks…"
            className="bg-transparent outline-none w-full placeholder:text-fg-subtle"
          />
          <kbd className="rounded border border-border bg-bg-muted px-1.5 py-0.5 text-[10px] text-fg-muted">⌘K</kbd>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 pb-1.5 text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end }) => {
                const active = isActive(location.pathname, to, end)
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                      active
                        ? 'text-fg'
                        : 'text-fg-muted hover:bg-bg-muted hover:text-fg',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="bn-sidebar-indicator"
                        className="absolute inset-y-1 left-0 w-1 rounded-r-full bg-gradient-to-b from-brand-400 to-brand-600"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="bn-sidebar-bg"
                        className="absolute inset-0 rounded-lg bg-brand-100 dark:bg-brand-900/30"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Icon className={cn('h-4 w-4 relative z-10', active && 'text-brand-600 dark:text-brand-300')} />
                    <span className="relative z-10">{label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}

        <AnimatePresence>
          {user?.role === 'ADMIN' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="px-3 pb-1.5 text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
                Admin
              </div>
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300' : 'text-fg-muted hover:bg-bg-muted',
                  )
                }
              >
                <ShieldCheck className="h-4 w-4" /> Admin
              </NavLink>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <div className="px-4 py-3 border-t border-border">
        <div className="flex items-center justify-between text-xs text-fg-subtle">
          <span>v0.1.0</span>
          <span className="inline-flex items-center gap-1.5">
            <Rocket className="h-3 w-3" /> prototype
          </span>
        </div>
      </div>
    </aside>
  )
}

function isActive(pathname: string, to: string, end?: boolean) {
  if (end) return pathname === to
  return pathname === to || pathname.startsWith(to + '/')
}
