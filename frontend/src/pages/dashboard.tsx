import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Activity, Lightbulb, Rocket, ShieldCheck, Target, TrendingUp, Sparkles, ArrowRight,
  Wand2, Compass,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { KPI } from '@/components/ui/kpi'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { StaggerContainer, StaggerItem } from '@/components/ui/stagger-container'
import { api } from '@/lib/api'
import { useAuth } from '@/store/auth'
import { useActiveStartup } from '@/store/active-startup'

type Overview = {
  startup: { id: number; name: string; one_line_idea: string; stage: string; industry?: string | null; team_size: number } | null
  kpis: { total_startups: number; open_tasks: number; completed_tasks: number; metrics_recorded: number }
  recent_tasks: { id: number; title: string; status: string; priority: string }[]
}
type Health = {
  overall: number; validation: number; market: number; product: number
  traction: number; financial: number; execution: number
  weakest_area: string; strongest_area: string; recommended_action: string
}
type NextActions = { actions: { title: string; priority: string; reason: string }[]; generated_at: string }

export default function DashboardPage() {
  const { user } = useAuth()
  const startupId = useActiveStartup((s) => s.startupId)

  const { data: overview, isLoading } = useQuery({
    queryKey: ['overview', startupId],
    enabled: startupId != null,
    queryFn: async () => (await api.get<Overview>(`/api/dashboard/overview?startup_id=${startupId}`)).data,
  })

  const { data: health } = useQuery({
    queryKey: ['health', startupId],
    enabled: startupId != null,
    queryFn: async () => (await api.get<Health>(`/api/ai/startup/${startupId}/health`)).data,
  })

  const { data: actions } = useQuery({
    queryKey: ['next-actions', startupId],
    enabled: startupId != null,
    queryFn: async () => (await api.post<NextActions>(`/api/ai/startup/${startupId}/next-actions`)).data,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="bn-shimmer h-28 w-full rounded-2xl border border-border" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bn-shimmer h-24 rounded-2xl border border-border" />
          ))}
        </div>
      </div>
    )
  }

  if (!startupId || !overview?.startup) {
    return (
      <ScrollReveal>
        <Card className="overflow-hidden">
          <div className="aurora" />
          <CardHeader className="relative">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-glow">
              <Sparkles className="h-7 w-7" />
            </div>
            <CardTitle className="text-center text-display-3 mt-4">
              Welcome to <span className="text-gradient">BizzNova</span>
            </CardTitle>
            <CardDescription className="text-center">
              Create your first startup to unlock the AI operating system.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-8">
            <Link to="/startups/new">
              <InteractiveHoverButton
                text="Create your first startup"
                className="border border-brand-500 bg-brand-500 text-white"
              />
            </Link>
          </CardContent>
        </Card>
      </ScrollReveal>
    )
  }

  return (
    <div className="space-y-8">
      {/* Hero strip */}
      <ScrollReveal>
        <header className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-bg-subtle to-bg p-6 md:p-8">
          <div className="aurora" />
          <div className="grid-bg absolute inset-0 opacity-40" />
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-sm text-fg-muted">{user?.role} workspace</div>
              <h1 className="mt-1 text-display-2">
                <span className="text-fg">{overview.startup.name}</span>
              </h1>
              <p className="mt-2 max-w-2xl text-fg-muted">{overview.startup.one_line_idea}</p>
              <div className="mt-3 flex items-center gap-2">
                <Badge tone="brand">{overview.startup.stage}</Badge>
                {overview.startup.industry && <Badge tone="neutral">{overview.startup.industry}</Badge>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/idea">
                <InteractiveHoverButton
                  text="Analyze Startup"
                  className="border border-brand-500 bg-brand-500 text-white"
                />
              </Link>
              <Link to="/roadmap">
                <Button variant="outline">View Roadmap</Button>
              </Link>
            </div>
          </div>
        </header>
      </ScrollReveal>

      {/* KPIs */}
      <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StaggerItem>
          <KPI
            label="Health"
            value={health ? `${health.overall}/100` : '—'}
            tone="brand"
            icon={<ShieldCheck className="h-4 w-4" />}
            hint={health ? `Strongest: ${health.strongest_area}` : undefined}
          />
        </StaggerItem>
        <StaggerItem>
          <KPI label="Open tasks" value={overview.kpis.open_tasks} icon={<Activity className="h-4 w-4" />} />
        </StaggerItem>
        <StaggerItem>
          <KPI label="Completed" value={overview.kpis.completed_tasks} icon={<Rocket className="h-4 w-4" />} tone="success" />
        </StaggerItem>
        <StaggerItem>
          <KPI label="Metrics recorded" value={overview.kpis.metrics_recorded} icon={<TrendingUp className="h-4 w-4" />} />
        </StaggerItem>
      </StaggerContainer>

      {/* AI Next Action card */}
      <ScrollReveal>
        <div className="relative overflow-hidden rounded-2xl border border-brand-500/30 bg-gradient-to-br from-brand-500/10 via-bg-subtle to-violet-500/10 p-6 md:p-8">
          <div className="aurora" />
          <div className="relative z-10 grid lg:grid-cols-[1fr_auto] gap-6 items-start">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-brand-700 dark:text-brand-300">
                <Wand2 className="h-3 w-3" />
                BizzNova Intelligence
              </div>
              <h2 className="mt-3 text-display-3">
                {actions?.actions?.[0]
                  ? <>Your strongest move right now: <span className="text-gradient">{actions.actions[0].title}</span></>
                  : <>Here’s what needs your attention.</>}
              </h2>
              {actions?.actions?.[0]?.reason && (
                <p className="mt-2 text-fg-muted max-w-2xl">{actions.actions[0].reason}</p>
              )}
              {!actions?.actions?.length && health && (
                <p className="mt-2 text-fg-muted max-w-2xl">{health.recommended_action}</p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Link to="/tasks">
                  <Button>
                    <Lightbulb className="h-4 w-4" /> Create Tasks
                  </Button>
                </Link>
                <Link to="/idea">
                  <Button variant="outline">
                    <Sparkles className="h-4 w-4" /> View Idea Analysis
                  </Button>
                </Link>
                <Link to="/roadmap">
                  <Button variant="ghost">
                    <Compass className="h-4 w-4" /> Roadmap
                  </Button>
                </Link>
              </div>
            </div>

            {actions?.actions && actions.actions.length > 0 && (
              <ol className="space-y-2 lg:w-80">
                {actions.actions.slice(0, 3).map((a, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.08, duration: 0.4 }}
                    className="flex items-start gap-3 rounded-xl border border-border bg-bg-subtle/60 p-3"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-500 text-white text-xs font-bold shrink-0">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{a.title}</div>
                      <div className="text-xs text-fg-muted line-clamp-2">{a.reason}</div>
                    </div>
                    <Badge
                      tone={a.priority === 'HIGH' ? 'warning' : 'neutral'}
                      className="shrink-0"
                    >
                      {a.priority}
                    </Badge>
                  </motion.li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </ScrollReveal>

      {/* Health + AI Insight */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Startup health</CardTitle>
            <CardDescription>Deterministic score from your structured inputs.</CardDescription>
          </CardHeader>
          <CardContent>
            {health ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {([
                  ['Validation', health.validation],
                  ['Market', health.market],
                  ['Product', health.product],
                  ['Traction', health.traction],
                  ['Financial', health.financial],
                  ['Execution', health.execution],
                ] as [string, number][]).map(([k, v], i) => (
                  <motion.div
                    key={k}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i, duration: 0.45 }}
                    className="rounded-xl border border-border p-3 bg-bg-subtle/40"
                  >
                    <div className="flex items-baseline justify-between">
                      <div className="text-fg-muted text-xs">{k}</div>
                      <div className="text-lg font-semibold">
                        <AnimatedNumber value={v} />
                        <span className="text-xs text-fg-muted">/100</span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-bg-muted overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${v}%` }}
                        transition={{ duration: 0.9, ease: [0.32, 0.72, 0, 1], delay: 0.1 * i }}
                        className={
                          v >= 75 ? 'h-full bg-success'
                          : v >= 50 ? 'h-full bg-brand-500'
                          : v >= 25 ? 'h-full bg-warning'
                          : 'h-full bg-danger'
                        }
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-fg-muted">Health score unavailable.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Lightbulb className="h-4 w-4" /> AI insight</CardTitle>
            <CardDescription>What the system thinks right now.</CardDescription>
          </CardHeader>
          <CardContent>
            {health ? (
              <>
                <div className="text-sm">
                  <span className="text-fg-muted">Weakest area:</span>{' '}
                  <span className="font-medium capitalize">{health.weakest_area}</span>
                </div>
                <p className="mt-2 text-sm text-fg-muted">{health.recommended_action}</p>
                <Link to="/idea" className="mt-4 inline-block">
                  <Button size="sm" variant="outline">
                    <Sparkles className="h-3.5 w-3.5" /> Run idea analysis
                  </Button>
                </Link>
              </>
            ) : (
              <div className="text-fg-muted text-sm">No insight yet.</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tasks */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Do these next</CardTitle>
            <CardDescription>Top 3 actions for your current stage.</CardDescription>
          </CardHeader>
          <CardContent>
            {actions?.actions?.length ? (
              <ol className="space-y-3">
                {actions.actions.map((a, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="h-7 w-7 rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 grid place-items-center text-xs font-semibold shrink-0">
                      {i + 1}
                    </span>
                    <div>
                      <div className="font-medium text-sm">{a.title}</div>
                      <div className="text-xs text-fg-muted">{a.reason}</div>
                    </div>
                    <Badge tone={a.priority === 'HIGH' ? 'warning' : 'neutral'} className="ml-auto self-start">
                      {a.priority}
                    </Badge>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="text-sm text-fg-muted">No suggestions yet.</div>
            )}
            <Link
              to="/tasks"
              className="text-xs text-brand-600 hover:underline mt-3 inline-flex items-center gap-1"
            >
              Go to tasks <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent tasks</CardTitle>
            <CardDescription>Your last activity.</CardDescription>
          </CardHeader>
          <CardContent>
            {overview.recent_tasks.length === 0 ? (
              <div className="text-sm text-fg-muted">No tasks yet. Create one to get rolling.</div>
            ) : (
              <ul className="divide-y divide-border">
                {overview.recent_tasks.map((t) => (
                  <li key={t.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm">{t.title}</div>
                      <div className="text-xs text-fg-muted">{t.priority} priority</div>
                    </div>
                    <Badge tone={t.status === 'COMPLETED' ? 'success' : t.status === 'BLOCKED' ? 'danger' : 'brand'}>
                      {t.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
