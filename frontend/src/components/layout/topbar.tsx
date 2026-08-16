import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell, Moon, Sun, Search, LogOut, Settings as SettingsIcon, User as UserIcon,
  HelpCircle, Sparkles, Command,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StartupSwitcher } from './startup-switcher'
import { useAuth } from '@/store/auth'
import { cn } from '@/lib/utils'
import { CommandPalette } from '@/components/ui/command-palette'

export function Topbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [bellPulse, setBellPulse] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Tiny bell pulse on mount
  useEffect(() => {
    setBellPulse(true)
    const t = setTimeout(() => setBellPulse(false), 1400)
    return () => clearTimeout(t)
  }, [])

  return (
    <>
      <header className="h-14 border-b border-border bg-bg/80 backdrop-blur sticky top-0 z-30 flex items-center justify-between gap-3 px-4 md:px-6">
        <div className="hidden md:flex items-center gap-3">
          <div className="text-sm text-fg-muted">
            Welcome back,{' '}
            <span className="text-fg font-medium">{user?.full_name || 'Founder'}</span>
          </div>
        </div>

        <button
          onClick={() => setPaletteOpen(true)}
          className="ml-auto md:ml-0 flex items-center gap-2 h-9 rounded-lg border border-border bg-bg-subtle px-3 text-sm text-fg-muted hover:border-brand-400 hover:text-fg transition-colors"
        >
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline">Search anything…</span>
          <kbd className="hidden sm:inline rounded border border-border bg-bg-muted px-1.5 py-0.5 text-[10px] text-fg-muted">
            ⌘K
          </kbd>
        </button>

        <div className="flex items-center gap-2">
          <StartupSwitcher />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open command palette"
            onClick={() => setPaletteOpen(true)}
            className="hidden md:inline-flex"
          >
            <Command className="h-4 w-4" />
          </Button>

          <Button variant="ghost" size="icon" aria-label="Notifications" onClick={() => navigate('/notifications')}>
            <motion.span
              animate={bellPulse ? { rotate: [0, -14, 12, -6, 0] } : { rotate: 0 }}
              transition={{ duration: 0.9, ease: [0.34, 1.56, 0.64, 1] }}
              className="inline-flex"
            >
              <Bell className="h-4 w-4" />
            </motion.span>
            <span className="sr-only">Notifications</span>
          </Button>

          <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={() => setDark((d) => !d)}>
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((m) => !m)}
              className="flex items-center gap-2 h-9 pl-1 pr-3 rounded-full border border-border bg-bg-subtle hover:bg-bg-muted transition-colors"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-white text-xs font-bold">
                {(user?.full_name || user?.email || '?').slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden sm:inline text-sm">{user?.full_name?.split(' ')[0] || 'You'}</span>
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-bg-subtle shadow-elevated z-40"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <div className="p-3 border-b border-border">
                    <div className="text-sm font-semibold">{user?.full_name || 'Founder'}</div>
                    <div className="text-xs text-fg-muted truncate">{user?.email}</div>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-brand-100 dark:bg-brand-900/40 px-1.5 py-0.5 text-[10px] text-brand-700 dark:text-brand-300">
                      <Sparkles className="h-3 w-3" />
                      {user?.role}
                    </span>
                  </div>
                  <MenuItem icon={UserIcon} label="Profile" onClick={() => { navigate('/'); setMenuOpen(false) }} />
                  <MenuItem icon={SettingsIcon} label="Settings" onClick={() => { navigate('/settings'); setMenuOpen(false) }} />
                  <MenuItem icon={HelpCircle} label="Help" onClick={() => setMenuOpen(false)} />
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-3 px-3 py-2 text-sm text-danger hover:bg-danger/10 transition-colors"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  )
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 px-3 py-2 text-sm text-fg hover:bg-bg-muted transition-colors',
      )}
    >
      <Icon className="h-4 w-4 text-fg-muted" />
      {label}
    </button>
  )
}
