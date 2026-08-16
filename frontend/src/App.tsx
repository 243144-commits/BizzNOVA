import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { ProtectedLayout, PlaceholderPage } from '@/pages/placeholder'
import { PageTransition } from '@/components/ui/page-transition'
import LoginPage from '@/pages/login'
import RegisterPage from '@/pages/register'
import WelcomePage from '@/pages/welcome'
import DashboardPage from '@/pages/dashboard'
import IdeaPage from '@/pages/idea'
import TasksPage from '@/pages/tasks'
import StartupsPage from '@/pages/startups-list'
import NewStartupPage from '@/pages/startups-new'
import MarketPage from '@/pages/market'
import CompetitorsPage from '@/pages/competitors'
import BusinessModelPage from '@/pages/business-model'
import RoadmapPage from '@/pages/roadmap'
import GrowthPage from '@/pages/growth'
import FailurePage from '@/pages/failure'
import RadarPage from '@/pages/radar'
import FundingPage from '@/pages/funding'
import LegalPage from '@/pages/legal'
import TeamPage from '@/pages/team'
import CompetitionsPage from '@/pages/competitions'
import NetworkPage from '@/pages/network'
import NotificationsPage from '@/pages/notifications'
import AdminPage from '@/pages/admin'

// Wraps a page element in a PageTransition so each route fades+slides in
function T({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>
}

export default function App() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/welcome" element={<T><WelcomePage /></T>} />
        <Route path="/login" element={<T><LoginPage /></T>} />
        <Route path="/register" element={<T><RegisterPage /></T>} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<T><DashboardPage /></T>} />
          <Route path="/idea" element={<T><IdeaPage /></T>} />
          <Route path="/startups" element={<T><StartupsPage /></T>} />
          <Route path="/startups/new" element={<T><NewStartupPage /></T>} />
          <Route path="/tasks" element={<T><TasksPage /></T>} />
          <Route path="/market" element={<T><MarketPage /></T>} />
          <Route path="/competitors" element={<T><CompetitorsPage /></T>} />
          <Route path="/business-model" element={<T><BusinessModelPage /></T>} />
          <Route path="/roadmap" element={<T><RoadmapPage /></T>} />
          <Route path="/growth" element={<T><GrowthPage /></T>} />
          <Route path="/failure" element={<T><FailurePage /></T>} />
          <Route path="/radar" element={<T><RadarPage /></T>} />
          <Route path="/funding" element={<T><FundingPage /></T>} />
          <Route path="/legal" element={<T><LegalPage /></T>} />
          <Route path="/team" element={<T><TeamPage /></T>} />
          <Route path="/competitions" element={<T><CompetitionsPage /></T>} />
          <Route path="/network" element={<T><NetworkPage /></T>} />
          <Route path="/notifications" element={<T><NotificationsPage /></T>} />
          <Route path="/admin" element={<T><AdminPage /></T>} />
          <Route path="/settings" element={<T><PlaceholderPage title="Settings" /></T>} />
        </Route>
      </Routes>
    </AnimatePresence>
  )
}
