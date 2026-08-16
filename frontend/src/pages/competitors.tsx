import { useState } from 'react'
import { motion } from 'framer-motion'
import { Users, Plus, Trash2, Sparkles, RefreshCw, AlertTriangle } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { StaggerContainer, StaggerItem } from '@/components/ui/stagger-container'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type CompetitorResp = {
  id: number
  name: string
  product: string
  pricing: string
  target_audience: string
  strengths: string
  weaknesses: string
}

type GapAnalysisResp = {
  overall_gap_score: number
  key_advantages: string[]
  vulnerabilities: string[]
  market_positioning: string
  recommendations: string[]
}

export default function CompetitorsPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()
  const [isAdding, setIsAdding] = useState(false)
  const [newComp, setNewComp] = useState({ name: '', product: '', strengths: '', weaknesses: '' })

  const { data: competitors, isLoading: isCompsLoading } = useQuery({
    queryKey: ['competitors', startupId],
    queryFn: async () => (await api.get<CompetitorResp[]>(`/api/competitors/startup/${startupId}`)).data,
    enabled: !!startupId,
  })

  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysisResp | null>(null)

  const addCompMut = useMutation({
    mutationFn: async (payload: typeof newComp) => (await api.post(`/api/competitors/startup/${startupId}`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['competitors', startupId] })
      setIsAdding(false)
      setNewComp({ name: '', product: '', strengths: '', weaknesses: '' })
      toast.success('Competitor added')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to add competitor'),
  })

  const deleteCompMut = useMutation({
    mutationFn: async (id: number) => await api.delete(`/api/competitors/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['competitors', startupId] })
      toast.success('Competitor removed')
    },
    onError: () => toast.error('Failed to remove competitor'),
  })

  const gapAnalysisMut = useMutation({
    mutationFn: async () => (await api.post<GapAnalysisResp>(`/api/competitors/startup/${startupId}/gap-analysis`)).data,
    onSuccess: (data) => {
      setGapAnalysis(data)
      toast.success('Gap analysis generated')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to run gap analysis'),
  })

  if (!startupId) {
    return (
      <PremiumPageShell icon={<Users className="h-6 w-6" />} title="Competitors & Gap Analysis" description="Track who you are up against and discover your unique advantages." accent="fuchsia">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to manage competitors.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  return (
    <PremiumPageShell
      icon={<Users className="h-6 w-6" />}
      title="Competitors & Gap Analysis"
      description="Track who you are up against and discover your unique advantages."
      accent="fuchsia"
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setIsAdding(!isAdding)}>
            <Plus className="h-4 w-4 mr-1" /> Add Competitor
          </Button>
          <Button
            onClick={() => gapAnalysisMut.mutate()}
            disabled={gapAnalysisMut.isPending || !competitors?.length}
            size="sm"
          >
            {gapAnalysisMut.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {gapAnalysis ? 'Regenerate' : 'Run Gap Analysis'}
          </Button>
        </div>
      }
    >
      <div className="space-y-8">
        {/* Add competitor form */}
        {isAdding && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-brand-500 shadow-glow">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Add New Competitor</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Competitor Name"><Input value={newComp.name} onChange={e => setNewComp({...newComp, name: e.target.value})} placeholder="e.g. Acme Corp" /></Field>
                  <Field label="Core Product"><Input value={newComp.product} onChange={e => setNewComp({...newComp, product: e.target.value})} placeholder="e.g. CRM Software" /></Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Their Strengths"><Input value={newComp.strengths} onChange={e => setNewComp({...newComp, strengths: e.target.value})} placeholder="e.g. Huge budget, brand trust" /></Field>
                  <Field label="Their Weaknesses"><Input value={newComp.weaknesses} onChange={e => setNewComp({...newComp, weaknesses: e.target.value})} placeholder="e.g. Slow, outdated UI" /></Field>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <Button variant="ghost" onClick={() => setIsAdding(false)}>Cancel</Button>
                  <Button onClick={() => addCompMut.mutate(newComp)} disabled={!newComp.name || addCompMut.isPending}>Save</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Gap Analysis */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Gap Analysis</h2>

          {!competitors?.length ? (
            <div className="text-sm text-warning-600 dark:text-warning-400 p-3 bg-warning-50 dark:bg-warning-900/20 rounded-xl border border-warning-200 dark:border-warning-800 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Add at least one competitor below to run a gap analysis.
            </div>
          ) : !gapAnalysis ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-fuchsia-500/20 to-brand-500/20 grid place-items-center mb-4">
                  <Sparkles className="h-7 w-7 text-fuchsia-500 opacity-60" />
                </div>
                <p className="font-medium text-fg-muted">No gap analysis yet</p>
                <p className="text-sm text-fg-subtle mt-1 max-w-xs">Click "Run Gap Analysis" above to compare your startup against all added competitors.</p>
              </CardContent>
            </Card>
          ) : (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <Card className="overflow-hidden">
                <div className="aurora" />
                <CardHeader className="pb-3 relative">
                  <div className="flex items-center justify-between">
                    <CardTitle>Strategic Positioning</CardTitle>
                    <Badge tone="brand">AI Estimate</Badge>
                  </div>
                </CardHeader>
                <CardContent className="relative">
                  <p className="text-sm leading-relaxed">{gapAnalysis.market_positioning}</p>
                  <div className="mt-4 p-4 rounded-xl bg-bg-muted flex items-center gap-5">
                    <div className="text-4xl font-bold text-brand-600 dark:text-brand-400">
                      <AnimatedNumber value={gapAnalysis.overall_gap_score} />
                      <span className="text-lg text-fg-muted">/100</span>
                    </div>
                    <div className="text-sm text-fg-muted leading-relaxed">
                      <strong className="text-fg">Gap Opportunity Score</strong> — How wide open the market gap is for your approach. Higher means less direct threat.
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-base text-success">✓ Key Advantages</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <ul className="space-y-2 text-sm">
                      {gapAnalysis.key_advantages.map((adv, i) => (
                        <li key={i} className="flex gap-2"><span className="text-success">•</span> {adv}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-3 border-b">
                    <CardTitle className="text-base text-danger">⚠ Vulnerabilities</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <ul className="space-y-2 text-sm">
                      {gapAnalysis.vulnerabilities.map((vuln, i) => (
                        <li key={i} className="flex gap-2"><span className="text-danger">•</span> {vuln}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}
        </section>

        {/* Competitors list */}
        <section className="space-y-4 pt-4 border-t border-border">
          <h2 className="text-lg font-semibold">Tracked Competitors ({competitors?.length || 0})</h2>

          {isCompsLoading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => <div key={i} className="bn-shimmer h-40 rounded-2xl border border-border" />)}
            </div>
          ) : !competitors?.length ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                <p className="text-fg-muted">No competitors added yet.</p>
                <p className="text-sm text-fg-subtle mt-1">Click "Add Competitor" to track who you're competing against.</p>
              </CardContent>
            </Card>
          ) : (
            <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {competitors.map((c) => (
                <StaggerItem key={c.id}>
                  <Card className="h-full hover:-translate-y-0.5 transition-transform">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-fuchsia-500 to-brand-500 grid place-items-center text-white font-bold text-sm shrink-0">
                            {c.name.slice(0, 1)}
                          </div>
                          <div>
                            <CardTitle className="text-base">{c.name}</CardTitle>
                            <CardDescription>{c.product || 'Unknown Product'}</CardDescription>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-fg-muted hover:text-danger" onClick={() => deleteCompMut.mutate(c.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div>
                        <span className="font-semibold text-xs uppercase text-success tracking-wider">Strengths</span>
                        <p className="mt-0.5 text-fg-muted">{c.strengths || '—'}</p>
                      </div>
                      <div>
                        <span className="font-semibold text-xs uppercase text-danger tracking-wider">Weaknesses</span>
                        <p className="mt-0.5 text-fg-muted">{c.weaknesses || '—'}</p>
                      </div>
                    </CardContent>
                  </Card>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </section>
      </div>
    </PremiumPageShell>
  )
}
