import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Radar as RadarIcon, Sparkles, Plus, Trash2, CheckCircle2, AlertOctagon, TrendingUp, ShieldAlert,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

type Opportunity = {
  id: number
  title: string
  category?: string | null
  description?: string | null
  rationale?: string | null
  impact_score: number
  is_explored: number
}

type Risk = {
  id: number
  title: string
  category?: string | null
  level: RiskLevel
  reason?: string | null
  impact?: string | null
  recommended_action?: string | null
  is_resolved: number
}

const RISK_TONE: Record<RiskLevel, 'success' | 'brand' | 'warning' | 'danger'> = {
  LOW: 'success',
  MEDIUM: 'brand',
  HIGH: 'warning',
  CRITICAL: 'danger',
}

export default function RadarPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()

  const { data: opportunities } = useQuery({
    queryKey: ['opportunities', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<Opportunity[]>(`/api/radar/startup/${startupId}/opportunities`)).data,
  })

  const { data: risks } = useQuery({
    queryKey: ['risks', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<Risk[]>(`/api/radar/startup/${startupId}/risks`)).data,
  })

  const generateMut = useMutation({
    mutationFn: async () => (await api.post(`/api/radar/startup/${startupId}/radar/generate`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['opportunities', startupId] })
      qc.invalidateQueries({ queryKey: ['risks', startupId] })
      toast.success('Radar refreshed')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to generate radar'),
  })

  // Manual entry
  const [showOppForm, setShowOppForm] = useState(false)
  const [oppTitle, setOppTitle] = useState('')
  const [oppCategory, setOppCategory] = useState('market')
  const [oppDesc, setOppDesc] = useState('')
  const [oppImpact, setOppImpact] = useState(50)

  const [showRiskForm, setShowRiskForm] = useState(false)
  const [riskTitle, setRiskTitle] = useState('')
  const [riskCategory, setRiskCategory] = useState('execution')
  const [riskLevel, setRiskLevel] = useState<RiskLevel>('MEDIUM')
  const [riskReason, setRiskReason] = useState('')

  const createOpp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startupId) return
    try {
      await api.post(`/api/radar/startup/${startupId}/opportunities`, {
        title: oppTitle,
        category: oppCategory,
        description: oppDesc,
        impact_score: Number(oppImpact),
      })
      toast.success('Opportunity added')
      setOppTitle(''); setOppDesc(''); setShowOppForm(false)
      qc.invalidateQueries({ queryKey: ['opportunities', startupId] })
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to add opportunity')
    }
  }

  const createRisk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startupId) return
    try {
      await api.post(`/api/radar/startup/${startupId}/risks`, {
        title: riskTitle,
        category: riskCategory,
        level: riskLevel,
        reason: riskReason,
      })
      toast.success('Risk added')
      setRiskTitle(''); setRiskReason(''); setShowRiskForm(false)
      qc.invalidateQueries({ queryKey: ['risks', startupId] })
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to add risk')
    }
  }

  const toggleOppExplored = async (opp: Opportunity) => {
    try {
      await api.patch(`/api/radar/opportunities/${opp.id}`, { is_explored: opp.is_explored ? 0 : 1 })
      qc.invalidateQueries({ queryKey: ['opportunities', startupId] })
    } catch (err: any) {
      toast.error('Failed to update')
    }
  }

  const toggleRiskResolved = async (r: Risk) => {
    try {
      await api.patch(`/api/radar/risks/${r.id}`, { is_resolved: r.is_resolved ? 0 : 1 })
      qc.invalidateQueries({ queryKey: ['risks', startupId] })
    } catch (err: any) {
      toast.error('Failed to update')
    }
  }

  const deleteOpp = async (id: number) => {
    try {
      await api.delete(`/api/radar/opportunities/${id}`)
      qc.invalidateQueries({ queryKey: ['opportunities', startupId] })
      toast.success('Removed')
    } catch (err: any) {
      toast.error('Failed to delete')
    }
  }

  const deleteRisk = async (id: number) => {
    try {
      await api.delete(`/api/radar/risks/${id}`)
      qc.invalidateQueries({ queryKey: ['risks', startupId] })
      toast.success('Removed')
    } catch (err: any) {
      toast.error('Failed to delete')
    }
  }

  if (!startupId) {
    return (
      <PremiumPageShell icon={<RadarIcon className="h-6 w-6" />} title="Opportunity & Risk Radar" description="Surface what's working for you and what could kill you." accent="amber">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to view its radar.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  return (
    <PremiumPageShell
      icon={<RadarIcon className="h-6 w-6" />}
      title="Opportunity & Risk Radar"
      description="Surface what's working for you and what could kill you."
      accent="amber"
      actions={
        <Button onClick={() => generateMut.mutate()} disabled={generateMut.isPending}>
          <Sparkles className={`h-4 w-4 ${generateMut.isPending ? 'animate-spin' : ''}`} />
          {generateMut.isPending ? 'Generating…' : 'AI-Generate Radar'}
        </Button>
      }
    >
      <div className="space-y-8">

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Opportunities */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" /> Opportunities
            </h2>
            <Button size="sm" variant="outline" onClick={() => setShowOppForm(!showOppForm)}>
              <Plus className="h-3 w-3" /> Add
            </Button>
          </div>

          {showOppForm && (
            <Card>
              <CardContent className="pt-4">
                <form onSubmit={createOpp} className="space-y-3">
                  <input
                    required
                    value={oppTitle}
                    onChange={e => setOppTitle(e.target.value)}
                    placeholder="Title (e.g. Expand to enterprise tier)"
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                  />
                  <select
                    value={oppCategory}
                    onChange={e => setOppCategory(e.target.value)}
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="market">Market</option>
                    <option value="pricing">Pricing</option>
                    <option value="feature">Feature</option>
                    <option value="geography">Geography</option>
                    <option value="partnership">Partnership</option>
                    <option value="positioning">Positioning</option>
                  </select>
                  <textarea
                    value={oppDesc}
                    onChange={e => setOppDesc(e.target.value)}
                    placeholder="Why is this an opportunity?"
                    rows={2}
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <label className="text-xs">Impact</label>
                    <input
                      type="range" min="0" max="100" value={oppImpact}
                      onChange={e => setOppImpact(Number(e.target.value))}
                    />
                    <span className="text-xs">{oppImpact}</span>
                  </div>
                  <Button type="submit" size="sm">Save</Button>
                </form>
              </CardContent>
            </Card>
          )}

          {!opportunities?.length ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-8 text-center text-fg-muted">
                <TrendingUp className="h-10 w-10 mb-2 opacity-20" />
                <p className="text-sm">No opportunities yet.</p>
                <p className="text-xs mt-1">Click "AI-Generate Radar" or "Add".</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {opportunities.map((o, i) => (
                <motion.div
                  key={o.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card className={o.is_explored ? 'opacity-60' : ''}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="text-sm">{o.title}</CardTitle>
                          {o.category && <CardDescription className="capitalize text-xs mt-1">{o.category}</CardDescription>}
                        </div>
                        <div className="flex items-center gap-1">
                          <Badge tone={o.impact_score >= 70 ? 'success' : o.impact_score >= 40 ? 'brand' : 'neutral'}>
                            Impact {o.impact_score}
                          </Badge>
                          {o.is_explored ? <Badge tone="success">Explored</Badge> : null}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-2">
                      {o.description && <p className="text-sm">{o.description}</p>}
                      {o.rationale && (
                        <div className="text-xs bg-bg-muted rounded p-2">
                          <span className="font-semibold uppercase text-fg-muted">Rationale: </span>
                          {o.rationale}
                        </div>
                      )}
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => toggleOppExplored(o)}>
                          {o.is_explored ? 'Mark Unexplored' : 'Mark Explored'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteOpp(o.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* Risks */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500" /> Risks
            </h2>
            <Button size="sm" variant="outline" onClick={() => setShowRiskForm(!showRiskForm)}>
              <Plus className="h-3 w-3" /> Add
            </Button>
          </div>

          {showRiskForm && (
            <Card>
              <CardContent className="pt-4">
                <form onSubmit={createRisk} className="space-y-3">
                  <input
                    required
                    value={riskTitle}
                    onChange={e => setRiskTitle(e.target.value)}
                    placeholder="Title (e.g. Solo founder burnout)"
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={riskCategory}
                      onChange={e => setRiskCategory(e.target.value)}
                      className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="market">Market</option>
                      <option value="product">Product</option>
                      <option value="traction">Traction</option>
                      <option value="financial">Financial</option>
                      <option value="team">Team</option>
                      <option value="execution">Execution</option>
                      <option value="operational">Operational</option>
                      <option value="legal">Legal</option>
                    </select>
                    <select
                      value={riskLevel}
                      onChange={e => setRiskLevel(e.target.value as RiskLevel)}
                      className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>
                  <textarea
                    value={riskReason}
                    onChange={e => setRiskReason(e.target.value)}
                    placeholder="Why is this a risk?"
                    rows={2}
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                  />
                  <Button type="submit" size="sm">Save</Button>
                </form>
              </CardContent>
            </Card>
          )}

          {!risks?.length ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-8 text-center text-fg-muted">
                <CheckCircle2 className="h-10 w-10 mb-2 text-emerald-500 opacity-40" />
                <p className="text-sm">No risks on file.</p>
                <p className="text-xs mt-1">Click "AI-Generate Radar" or "Add".</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {risks.map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card className={r.is_resolved ? 'opacity-60' : ''}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="text-sm flex items-center gap-2">
                            {r.is_resolved ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <AlertOctagon className="h-4 w-4 text-red-500" />}
                            {r.title}
                          </CardTitle>
                          {r.category && <CardDescription className="capitalize text-xs mt-1">{r.category}</CardDescription>}
                        </div>
                        <Badge tone={RISK_TONE[r.level]}>{r.level}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-2">
                      {r.reason && <p className="text-sm">{r.reason}</p>}
                      {r.recommended_action && (
                        <div className="text-xs bg-bg-muted rounded p-2">
                          <span className="font-semibold uppercase text-fg-muted">Recommended action: </span>
                          {r.recommended_action}
                        </div>
                      )}
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => toggleRiskResolved(r)}>
                          {r.is_resolved ? 'Reopen' : 'Mark Resolved'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteRisk(r.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </section>
      </div>
      </div>
    </PremiumPageShell>
  )
}
