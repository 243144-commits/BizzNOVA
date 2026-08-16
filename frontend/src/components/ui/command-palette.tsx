import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Lightbulb, BarChart3, Users, Briefcase, Trophy,
  MessageCircle, Target, FileText, Rocket, Network, Sparkles, Search,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type Item = {
  label: string
  description?: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  group: 'Go' | 'Build' | 'Grow' | 'Network'
}

const ITEMS: Item[] = [
  { label: 'Go to Dashboard', to: '/', icon: LayoutDashboard, group: 'Go' },
  { label: 'Go to Market', to: '/market', icon: Target, group: 'Go' },
  { label: 'Go to Competitors', to: '/competitors', icon: Users, group: 'Go' },
  { label: 'Go to Idea Analyzer', to: '/idea', icon: Lightbulb, group: 'Build' },
  { label: 'Go to Roadmap', to: '/roadmap', icon: FileText, group: 'Build' },
  { label: 'Go to Tasks', to: '/tasks', icon: BarChart3, group: 'Build' },
  { label: 'Go to Growth', to: '/growth', icon: TrendingUp, group: 'Grow' },
  { label: 'Go to Funding', to: '/funding', icon: Briefcase, group: 'Grow' },
  { label: 'Go to Failure Diagnosis', to: '/failure', icon: Sparkles, group: 'Grow' },
  { label: 'Go to Radar', to: '/radar', icon: Target, group: 'Grow' },
  { label: 'Find Mentor', to: '/team', icon: Users, group: 'Network' },
  { label: 'Go to Network', to: '/network', icon: Network, group: 'Network' },
  { label: 'Go to Competitions', to: '/competitions', icon: Trophy, group: 'Network' },
  { label: 'Go to Notifications', to: '/notifications', icon: MessageCircle, group: 'Go' },
  { label: 'Create Startup', to: '/startups/new', icon: Rocket, group: 'Build' },
]

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return ITEMS
    return ITEMS.filter(
      (i) => i.label.toLowerCase().includes(t) || i.group.toLowerCase().includes(t),
    )
  }, [q])

  useEffect(() => setActive(0), [q, open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActive((a) => Math.min(filtered.length - 1, a + 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActive((a) => Math.max(0, a - 1))
      } else if (e.key === 'Enter') {
        const item = filtered[active]
        if (item) {
          navigate(item.to)
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, filtered, active, navigate, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[80] grid place-items-start justify-center pt-[14vh] bg-bg/70 backdrop-blur"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(92vw,560px)] overflow-hidden rounded-2xl border border-border bg-bg-subtle shadow-elevated"
          >
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 text-fg-muted" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search BizzNova — go to a page, run an action…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-fg-subtle"
              />
              <kbd className="rounded border border-border bg-bg-muted px-1.5 py-0.5 text-[10px] text-fg-muted">
                Esc
              </kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {filtered.length === 0 && (
                <li className="px-3 py-6 text-center text-sm text-fg-muted">
                  No matches.
                </li>
              )}
              {filtered.map((it, i) => {
                const Icon = it.icon
                return (
                  <li key={it.to + it.label}>
                    <button
                      onMouseEnter={() => setActive(i)}
                      onClick={() => {
                        navigate(it.to)
                        onClose()
                      }}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        i === active
                          ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                          : 'text-fg hover:bg-bg-muted',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="flex-1">{it.label}</span>
                      <span className="text-[10px] uppercase tracking-wider text-fg-subtle">
                        {it.group}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="flex items-center justify-between border-t border-border px-3 py-2 text-[10px] uppercase tracking-wider text-fg-subtle">
              <span>↑ ↓ navigate</span>
              <span>↵ open</span>
              <span>esc close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// missing imports alias
function TrendingUp(props: { className?: string }) {
  return <BarChart3 {...props} />
}
