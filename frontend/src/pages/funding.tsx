import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  DollarSign, Wallet, TrendingUp, Sparkles, Plus, Trash2, Save, FileText, Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type Profile = {
  id: number
  monthly_revenue: number
  monthly_burn: number
  current_cash: number
  users: number
  growth_rate: number
  team_size: number
  funding_needed: number
  target_market_size?: string | null
  readiness_score: number
}

type Plan = {
  id: number
  funding_target: number
  product_allocation: number
  marketing_allocation: number
  operations_allocation: number
  team_allocation: number
  other_allocation: number
}

type InvestorSummary = {
  headline: string
  summary: string
  metrics_block: any
  ask_block: any
  bullets: string[]
  source: string
  generated_at: string
}

export default function FundingPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()

  const [monthlyRevenue, setMonthlyRevenue] = useState(0)
  const [monthlyBurn, setMonthlyBurn] = useState(0)
  const [currentCash, setCurrentCash] = useState(0)
  const [users, setUsers] = useState(0)
  const [growthRate, setGrowthRate] = useState(0)
  const [teamSize, setTeamSize] = useState(1)
  const [fundingNeeded, setFundingNeeded] = useState(0)
  const [targetMarket, setTargetMarket] = useState('')

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['funding-profile', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<Profile>(`/api/funding/startup/${startupId}/funding-profile`)).data,
  })

  const { data: plans } = useQuery({
    queryKey: ['funding-plans', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<Plan[]>(`/api/funding/startup/${startupId}/funding-plans`)).data,
  })

  const [summary, setSummary] = useState<InvestorSummary | null>(null)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    if (profile) {
      setMonthlyRevenue(profile.monthly_revenue)
      setMonthlyBurn(profile.monthly_burn)
      setCurrentCash(profile.current_cash)
      setUsers(profile.users)
      setGrowthRate(profile.growth_rate)
      setTeamSize(profile.team_size)
      setFundingNeeded(profile.funding_needed)
      setTargetMarket(profile.target_market_size || '')
    }
  }, [profile])

  const saveProfile = async () => {
    if (!startupId) return
    try {
      await api.put(`/api/funding/startup/${startupId}/funding-profile`, {
        monthly_revenue: Number(monthlyRevenue),
        monthly_burn: Number(monthlyBurn),
        current_cash: Number(currentCash),
        users: Number(users),
        growth_rate: Number(growthRate),
        team_size: Number(teamSize),
        funding_needed: Number(fundingNeeded),
        target_market_size: targetMarket || null,
      })
      qc.invalidateQueries({ queryKey: ['funding-profile', startupId] })
      toast.success('Profile saved')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to save profile')
    }
  }

  // Funding plan form
  const [showPlanForm, setShowPlanForm] = useState(false)
  const [planTarget, setPlanTarget] = useState(500000)
  const [planProduct, setPlanProduct] = useState(40)
  const [planMkt, setPlanMkt] = useState(25)
  const [planOps, setPlanOps] = useState(10)
  const [planTeam, setPlanTeam] = useState(20)
  const [planOther, setPlanOther] = useState(5)

  const createPlan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startupId) return
    try {
      await api.post(`/api/funding/startup/${startupId}/funding-plans`, {
        funding_target: Number(planTarget),
        product_allocation: Number(planProduct),
        marketing_allocation: Number(planMkt),
        operations_allocation: Number(planOps),
        team_allocation: Number(planTeam),
        other_allocation: Number(planOther),
      })
      qc.invalidateQueries({ queryKey: ['funding-plans', startupId] })
      toast.success('Plan created')
      setShowPlanForm(false)
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to create plan')
    }
  }

  const deletePlan = async (id: number) => {
    try {
      await api.delete(`/api/funding/startup/${startupId}/funding-plans/${id}`)
      qc.invalidateQueries({ queryKey: ['funding-plans', startupId] })
    } catch (err) {
      toast.error('Failed to delete')
    }
  }

  const generateSummary = async () => {
    if (!startupId) return
    setGenerating(true)
    try {
      const res = await api.post<InvestorSummary>(`/api/funding/startup/${startupId}/investor-summary`)
      setSummary(res.data)
      toast.success('Investor summary generated')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to generate summary')
    } finally {
      setGenerating(false)
    }
  }

  if (!startupId) {
    return (
      <PremiumPageShell icon={<DollarSign className="h-6 w-6" />} title="Funding" description="Readiness, allocation, and a 1-page investor summary." accent="emerald">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to manage funding.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  if (profileLoading) return <div className="text-fg-muted">Loading…</div>

  const readiness = profile?.readiness_score ?? 0
  const readinessTone = readiness >= 70 ? 'success' : readiness >= 40 ? 'brand' : 'warning'

  return (
    <PremiumPageShell
      icon={<DollarSign className="h-6 w-6" />}
      title="Funding"
      description="Readiness, allocation, and a 1-page investor summary."
      accent="emerald"
    >
      <div className="space-y-8">

      {/* Readiness gauge */}
      <section className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Readiness Score</CardTitle>
            <CardDescription>Deterministic, transparent scoring.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <svg width="180" height="180" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="70" stroke="#1e293b" strokeWidth="14" fill="none" />
              <circle
                cx="90" cy="90" r="70"
                stroke={readiness >= 70 ? '#10b981' : readiness >= 40 ? '#6366f1' : '#f59e0b'}
                strokeWidth="14"
                fill="none"
                strokeDasharray={`${(readiness / 100) * 2 * Math.PI * 70} ${2 * Math.PI * 70}`}
                strokeLinecap="round"
                transform="rotate(-90 90 90)"
              />
              <text x="90" y="88" textAnchor="middle" fontSize="36" fontWeight="700" fill="currentColor">{readiness}</text>
              <text x="90" y="112" textAnchor="middle" fontSize="12" fill="#64748b">/100</text>
            </svg>
            <Badge tone={readinessTone as any} className="mt-3">
              {readiness >= 70 ? 'Investor-ready' : readiness >= 40 ? 'Improving' : 'Early'}
            </Badge>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Financial Profile</CardTitle>
            <CardDescription>Inputs feed the readiness score.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <Field label="Monthly Revenue ($)" value={monthlyRevenue} onChange={setMonthlyRevenue} />
              <Field label="Monthly Burn ($)" value={monthlyBurn} onChange={setMonthlyBurn} />
              <Field label="Cash on Hand ($)" value={currentCash} onChange={setCurrentCash} />
              <Field label="Active Users" value={users} onChange={setUsers} />
              <Field label="MoM Growth (%)" value={growthRate} onChange={setGrowthRate} />
              <Field label="Team Size" value={teamSize} onChange={setTeamSize} />
              <Field label="Funding Needed ($)" value={fundingNeeded} onChange={setFundingNeeded} />
              <div className="col-span-2 md:col-span-3">
                <label className="block text-xs font-medium text-fg-muted mb-1">Target Market Size</label>
                <input
                  type="text"
                  value={targetMarket}
                  onChange={e => setTargetMarket(e.target.value)}
                  placeholder="e.g. $5B SaaS productivity tools"
                  className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button onClick={saveProfile}><Save className="h-4 w-4" /> Save Profile</Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Use-of-funds plans */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Wallet className="h-5 w-5 text-brand-500" /> Use-of-Funds Plans
          </h2>
          <Button variant="outline" onClick={() => setShowPlanForm(!showPlanForm)}>
            <Plus className="h-4 w-4" /> New Plan
          </Button>
        </div>

        {showPlanForm && (
          <Card>
            <CardContent className="pt-4">
              <form onSubmit={createPlan} className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Field label="Funding Target ($)" value={planTarget} onChange={setPlanTarget} />
                <Field label="Product %" value={planProduct} onChange={setPlanProduct} />
                <Field label="Marketing %" value={planMkt} onChange={setPlanMkt} />
                <Field label="Operations %" value={planOps} onChange={setPlanOps} />
                <Field label="Team %" value={planTeam} onChange={setPlanTeam} />
                <Field label="Other %" value={planOther} onChange={setPlanOther} />
                <div className="col-span-2 md:col-span-3 flex justify-end">
                  <Button type="submit">Create Plan</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {plans && plans.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-3">
            {plans.map(p => (
              <Card key={p.id} className="relative group">
                <Button size="sm" variant="ghost" onClick={() => deletePlan(p.id)} className="absolute top-3 right-3 opacity-0 group-hover:opacity-100">
                  <Trash2 className="h-3 w-3" />
                </Button>
                <CardHeader>
                  <CardTitle>${p.funding_target.toLocaleString()} raise</CardTitle>
                </CardHeader>
                <CardContent>
                  <AllocBar label="Product" pct={p.product_allocation} />
                  <AllocBar label="Marketing" pct={p.marketing_allocation} />
                  <AllocBar label="Team" pct={p.team_allocation} />
                  <AllocBar label="Operations" pct={p.operations_allocation} />
                  <AllocBar label="Other" pct={p.other_allocation} />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-8 text-center text-fg-muted">
              <Wallet className="h-10 w-10 mb-2 opacity-20" />
              <p className="text-sm">No funding plans yet.</p>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Investor summary */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand-500" /> 1-Page Investor Summary
          </h2>
          <Button onClick={generateSummary} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {generating ? 'Generating…' : 'Generate Summary'}
          </Button>
        </div>

        {summary ? (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle>{summary.headline}</CardTitle>
                <CardDescription>
                  Generated {new Date(summary.generated_at).toLocaleString()}
                  {summary.source === 'deterministic-fallback' && <Badge tone="brand" className="ml-2">AI Estimate</Badge>}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{summary.summary}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  {summary.metrics_block?.monthly_revenue !== undefined && (
                    <Stat label="MRR" value={`$${summary.metrics_block.monthly_revenue.toLocaleString()}`} />
                  )}
                  {summary.metrics_block?.monthly_burn !== undefined && (
                    <Stat label="Burn" value={`$${summary.metrics_block.monthly_burn.toLocaleString()}`} />
                  )}
                  {summary.metrics_block?.users !== undefined && (
                    <Stat label="Users" value={summary.metrics_block.users.toLocaleString()} />
                  )}
                  {summary.metrics_block?.runway_months && (
                    <Stat label="Runway" value={`${summary.metrics_block.runway_months} mo`} />
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" /> Highlights
                  </h4>
                  <ul className="space-y-1">
                    {summary.bullets.map((b, i) => (
                      <li key={i} className="text-sm flex gap-2">
                        <span className="text-brand-500">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="text-xs bg-bg-muted p-3 rounded">
                  <span className="font-semibold uppercase text-fg-muted">Ask: </span>
                  ${summary.ask_block?.funding_needed?.toLocaleString() ?? 0}
                  <span className="text-fg-muted ml-2">{summary.ask_block?.use_of_funds_focus}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-8 text-center text-fg-muted">
              <FileText className="h-10 w-10 mb-2 opacity-20" />
              <p className="text-sm">No investor summary generated yet.</p>
              <p className="text-xs mt-1">Click "Generate Summary" above.</p>
            </CardContent>
          </Card>
        )}
      </section>
      </div>
    </PremiumPageShell>
  )
}

function Field({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium text-fg-muted mb-1">{label}</label>
      <input
        type="number"
        step="any"
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
      />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-bg-muted rounded p-2">
      <div className="text-xs text-fg-muted">{label}</div>
      <div className="text-base font-semibold">{value}</div>
    </div>
  )
}

function AllocBar({ label, pct }: { label: string; pct: number }) {
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-fg-muted">{label}</span>
        <span className="font-medium">{pct}%</span>
      </div>
      <div className="h-2 bg-bg-muted rounded overflow-hidden">
        <div className="h-full bg-brand-500" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
    </div>
  )
}
