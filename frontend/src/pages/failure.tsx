import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { AlertTriangle, ShieldAlert, Activity, RefreshCw, Sparkles, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type FailureResp = {
  overall_risk_score: number
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  headline: string
  signals: {
    category: string
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    title: string
    evidence: string
    recommendation: string
  }[]
  survival_actions: string[]
  diagnosed_at: string
  source: string
}

const SEVERITY_TONE: Record<string, 'success' | 'brand' | 'warning' | 'danger'> = {
  LOW: 'success',
  MEDIUM: 'brand',
  HIGH: 'warning',
  CRITICAL: 'danger',
}

const SEVERITY_COLOR: Record<string, string> = {
  LOW: 'bg-emerald-500',
  MEDIUM: 'bg-amber-500',
  HIGH: 'bg-orange-500',
  CRITICAL: 'bg-red-500',
}

export default function FailurePage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['failure-diagnosis', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<FailureResp>(`/api/failure/startup/${startupId}/failure-diagnosis`)).data,
  })

  const reDiagnose = () => {
    qc.invalidateQueries({ queryKey: ['failure-diagnosis', startupId] })
    toast.success('Re-running diagnosis…')
  }

  if (!startupId) {
    return (
      <PremiumPageShell icon={<ShieldAlert className="h-6 w-6" />} title="Why Is My Startup Failing?" description="Deterministic diagnosis from your inputs, metrics, and tasks." accent="fuchsia">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to run a failure diagnosis.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  if (isLoading) {
    return (
      <PremiumPageShell icon={<ShieldAlert className="h-6 w-6" />} title="Why Is My Startup Failing?" description="Deterministic diagnosis from your inputs, metrics, and tasks." accent="fuchsia">
        <div className="text-fg-muted">Diagnosing your startup…</div>
      </PremiumPageShell>
    )
  }

  if (!data) {
    return <div className="text-fg-muted">No data available.</div>
  }

  // Visual risk gauge
  const score = data.overall_risk_score
  const radius = 60
  const circ = 2 * Math.PI * radius
  const dash = (score / 100) * circ

  return (
    <PremiumPageShell
      icon={<ShieldAlert className="h-6 w-6" />}
      title="Why Is My Startup Failing?"
      description="Deterministic diagnosis from your inputs, metrics, and tasks."
      accent="fuchsia"
      actions={
        <Button variant="outline" onClick={reDiagnose}>
          <RefreshCw className="h-4 w-4" /> Re-run
        </Button>
      }
    >
      <div className="space-y-8">

      {/* Top headline + gauge */}
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <CardContent className="pt-6 grid md:grid-cols-3 gap-6 items-center">
            <div className="flex flex-col items-center">
              <svg width="160" height="160" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r={radius} stroke="#1e293b" strokeWidth="12" fill="none" />
                <circle
                  cx="80" cy="80" r={radius}
                  stroke={data.risk_level === 'CRITICAL' || data.risk_level === 'HIGH' ? '#ef4444' : data.risk_level === 'MEDIUM' ? '#f59e0b' : '#10b981'}
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray={`${dash} ${circ}`}
                  strokeLinecap="round"
                  transform="rotate(-90 80 80)"
                />
                <text x="80" y="78" textAnchor="middle" fontSize="28" fontWeight="700" fill="currentColor">{score}</text>
                <text x="80" y="100" textAnchor="middle" fontSize="11" fill="#64748b">risk score</text>
              </svg>
              <Badge tone={SEVERITY_TONE[data.risk_level]} className="mt-2">{data.risk_level} RISK</Badge>
            </div>
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold">{data.headline}</h2>
              <p className="text-fg-muted mt-2 text-sm">
                Diagnosed from {data.signals.length} signal{data.signals.length === 1 ? '' : 's'} across market, traction, execution, financial, and team dimensions.
              </p>
              <div className="mt-3 flex items-center gap-2 text-xs text-fg-muted">
                <Activity className="h-3 w-3" />
                <span>Last run: {new Date(data.diagnosed_at).toLocaleString()}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.section>

      {/* Survival actions */}
      {data.survival_actions.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-500" /> Top 5 things to do this week
          </h2>
          <Card>
            <CardContent className="pt-6">
              <ol className="space-y-3">
                {data.survival_actions.map((action, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="h-7 w-7 rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 grid place-items-center text-xs font-semibold shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-sm">{action}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </section>
      )}

      {/* All signals */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" /> All signals
        </h2>
        {data.signals.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center p-12 text-center text-fg-muted">
              <CheckCircle2 className="h-12 w-12 mb-3 text-emerald-500 opacity-60" />
              <p>No failure signals detected.</p>
              <p className="text-sm mt-1">Keep shipping and logging metrics.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {data.signals.map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <CardTitle className="text-base">{s.title}</CardTitle>
                        <CardDescription className="capitalize mt-1">
                          {s.category} · {s.severity.toLowerCase()} severity
                        </CardDescription>
                      </div>
                      <Badge tone={SEVERITY_TONE[s.severity]}>{s.severity}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="text-xs">
                      <span className="font-semibold uppercase text-fg-muted">Evidence: </span>
                      <span className="text-sm">{s.evidence}</span>
                    </div>
                    <div className="text-xs">
                      <span className="font-semibold uppercase text-fg-muted">Recommendation: </span>
                      <span className="text-sm">{s.recommendation}</span>
                    </div>
                    <div className="pt-1">
                      <div className="h-1 rounded-full bg-bg-muted overflow-hidden">
                        <div className={`h-full ${SEVERITY_COLOR[s.severity]}`} style={{
                          width: s.severity === 'CRITICAL' ? '95%' : s.severity === 'HIGH' ? '70%' : s.severity === 'MEDIUM' ? '45%' : '20%',
                        }} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 text-xs text-fg-muted">
        <AlertTriangle className="h-3 w-3" />
        <span>This is a heuristic diagnosis, not a guarantee. Use it as a starting point for deeper investigation.</span>
      </div>
      </div>
    </PremiumPageShell>
  )
}
