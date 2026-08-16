import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area,
} from 'recharts'
import { BarChart3, TrendingUp, TrendingDown, Minus, Sparkles, Plus, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type GrowthResp = {
  series: { name: string; points: { period: string; value: number; delta: number | null }[] }[]
  latest: Record<string, number>
  changes: Record<string, number>
  summary: string
  computed_at: string
}

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6']

export default function GrowthPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('week')

  // Inline "Add Metric" form state
  const [showAdd, setShowAdd] = useState(false)
  const [metricName, setMetricName] = useState('users')
  const [metricValue, setMetricValue] = useState(0)
  const [metricNote, setMetricNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['growth', startupId, granularity],
    enabled: !!startupId,
    queryFn: async () => (await api.get<GrowthResp>(
      `/api/growth/startup/${startupId}/growth?granularity=${granularity}`
    )).data,
  })

  const submitMetric = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startupId) return
    setSubmitting(true)
    try {
      await api.post(`/api/metrics/startup/${startupId}`, {
        name: metricName,
        value: Number(metricValue),
        recorded_at: new Date().toISOString(),
        note: metricNote || null,
      })
      toast.success('Metric recorded')
      setShowAdd(false)
      setMetricValue(0)
      setMetricNote('')
      // Reload growth query
      window.location.reload() // simplest, avoids query wiring
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to record metric')
    } finally {
      setSubmitting(false)
    }
  }

  if (!startupId) {
    return (
      <PremiumPageShell icon={<BarChart3 className="h-6 w-6" />} title="Growth Analytics" description="Visualize how your key metrics are trending over time." accent="brand">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to view growth analytics.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  // Build a unified chart dataset: rows = periods, columns = each metric.
  const unified: Record<string, any>[] = []
  const periodSet = new Set<string>()
  data?.series.forEach(s => s.points.forEach(p => periodSet.add(p.period)))
  const periods = Array.from(periodSet).sort()
  periods.forEach(p => {
    const row: any = { period: p }
    data?.series.forEach(s => {
      const point = s.points.find(pt => pt.period === p)
      row[s.name] = point ? point.value : null
    })
    unified.push(row)
  })

  const changeIcon = (pct: number) => {
    if (pct > 1) return <TrendingUp className="h-4 w-4 text-emerald-500" />
    if (pct < -1) return <TrendingDown className="h-4 w-4 text-red-500" />
    return <Minus className="h-4 w-4 text-fg-muted" />
  }

  return (
    <PremiumPageShell
      icon={<BarChart3 className="h-6 w-6" />}
      title="Growth Analytics"
      description="Visualize how your key metrics are trending over time."
      accent="brand"
      actions={
        <div className="flex items-center gap-2">
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value as any)}
            className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
          >
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
          <Button onClick={() => setShowAdd(!showAdd)}>
            <Plus className="h-4 w-4" /> Record Metric
          </Button>
        </div>
      }
    >
      <div className="space-y-8">

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Record a new metric</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitMetric} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-fg-muted mb-1">Name</label>
                <select
                  value={metricName}
                  onChange={e => setMetricName(e.target.value)}
                  className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                >
                  <option value="users">Users</option>
                  <option value="active_users">Active Users</option>
                  <option value="signups">Signups</option>
                  <option value="revenue">Revenue</option>
                  <option value="mrr">MRR</option>
                  <option value="arr">ARR</option>
                  <option value="churn">Churn</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-fg-muted mb-1">Value</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={metricValue}
                  onChange={e => setMetricValue(Number(e.target.value))}
                  className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-fg-muted mb-1">Note (optional)</label>
                <input
                  type="text"
                  value={metricNote}
                  onChange={e => setMetricNote(e.target.value)}
                  placeholder="e.g. After onboarding campaign"
                  className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-4 flex justify-end">
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Save metric'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-fg-muted">Loading growth data…</div>
      ) : !data?.series.length ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-fg-muted">
            <BarChart3 className="h-12 w-12 mb-4 opacity-20" />
            <p>No metrics recorded yet.</p>
            <p className="text-sm mt-1">Click "Record Metric" above to start tracking your growth.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Latest values tiles */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Latest values</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {Object.entries(data.latest).map(([name, value]) => {
                const pct = data.changes[name] ?? 0
                return (
                  <Card key={name}>
                    <CardHeader className="pb-2">
                      <CardDescription className="capitalize">{name.replace(/_/g, ' ')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-semibold">{Number(value).toLocaleString()}</div>
                      <div className="mt-1 flex items-center gap-1 text-xs">
                        {changeIcon(pct)}
                        <span className={pct > 0 ? 'text-emerald-600' : pct < 0 ? 'text-red-600' : 'text-fg-muted'}>
                          {pct > 0 ? '+' : ''}{pct}%
                        </span>
                        <span className="text-fg-subtle">since first datapoint</span>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* Chart */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Trend chart</h2>
              <Badge tone="brand">Auto-bucketed</Badge>
            </div>
            <Card>
              <CardContent className="pt-6">
                <div className="h-[360px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={unified} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                      <defs>
                        {data.series.map((s, i) => (
                          <linearGradient key={s.name} id={`grad-${s.name}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.3} />
                            <stop offset="100%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0} />
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                      <XAxis dataKey="period" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }}
                      />
                      <Legend />
                      {data.series.map((s, i) => (
                        <Area
                          key={s.name}
                          type="monotone"
                          dataKey={s.name}
                          stroke={COLORS[i % COLORS.length]}
                          fill={`url(#grad-${s.name})`}
                          strokeWidth={2}
                          connectNulls
                        />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* AI summary */}
          <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-brand-500" /> Growth summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{data.summary}</p>
              </CardContent>
            </Card>
          </motion.section>

          <div className="flex items-center gap-2 text-xs text-fg-muted">
            <AlertCircle className="h-3 w-3" />
            <span>Growth charts are derived from metrics you record. Add weekly datapoints to see real trends.</span>
          </div>
        </>
      )}
      </div>
    </PremiumPageShell>
  )
}
