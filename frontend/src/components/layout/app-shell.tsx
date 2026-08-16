import { Outlet } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import { PageTransition } from '@/components/ui/page-transition'

export function AppShell() {
  const location = useLocation()
  return (
    <div className="flex h-full bg-bg">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto relative">
          {/* Subtle aurora behind every page */}
          <div className="pointer-events-none absolute inset-0 opacity-50">
            <div className="absolute inset-0 aurora" />
          </div>
          <div className="relative mx-auto max-w-7xl p-4 md:p-6">
            <AnimatePresence mode="wait">
              <div key={location.pathname}>
                <PageTransition>
                  <Outlet />
                </PageTransition>
              </div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  )
}
