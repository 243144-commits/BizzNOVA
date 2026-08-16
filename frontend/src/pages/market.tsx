import { useState } from 'react'
import { motion } from 'framer-motion'
import { Target, Users, AlertTriangle, Sparkles, RefreshCw } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { StaggerContainer, StaggerItem } from '@/components/ui/stagger-container'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type MarketAnalysisResp = {
  id: number
  target_customer: string
  customer_pain: string
  opportunity_score: number
  market_size_assumption: string
  existing_alternatives: string
  created_at: string
}

type PersonaResp = {
  id: number
  name: string
  age_range: string
  occupation: string
  goals: string
  pain_points: string
  buying_motivation: string
}

export default function MarketPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()

  const { data: analyses, isLoading: isAnalysesLoading } = useQuery({
    queryKey: ['market_analyses', startupId],
    queryFn: async () => (await api.get<MarketAnalysisResp[]>(`/api/market/startup/${startupId}`)).data,
    enabled: !!startupId,
  })

  const { data: personas, isLoading: isPersonasLoading } = useQuery({
    queryKey: ['personas', startupId],
    queryFn: async () => (await api.get<PersonaResp[]>(`/api/market/personas/startup/${startupId}`)).data,
    enabled: !!startupId,
  })

  const generateMarketMut = useMutation({
    mutationFn: async () => (await api.post(`/api/market/startup/${startupId}/generate`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['market_analyses', startupId] })
      toast.success('Market analysis generated')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to generate market analysis'),
  })

  const generatePersonasMut = useMutation({
    mutationFn: async () => (await api.post(`/api/market/personas/startup/${startupId}/generate`, { count: 2, target_customer: 'General' })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['personas', startupId] })
      toast.success('Personas generated')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to generate personas'),
  })

  if (!startupId) {
    return (
      <PremiumPageShell icon={<Target className="h-6 w-6" />} title="Market Analysis" description="Analyze your market opportunity and define your customer personas." accent="cyan">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to view market analysis.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  const latestAnalysis = analyses?.[analyses.length - 1]

  return (
    <PremiumPageShell
      icon={<Target className="h-6 w-6" />}
      title="Market Analysis"
      description="Analyze your market opportunity and define your customer personas."
      accent="cyan"
      actions={
        <InteractiveHoverButton
          text={latestAnalysis ? 'Regenerate' : 'Generate Analysis'}
          onClick={() => generateMarketMut.mutate()}
          disabled={generateMarketMut.isPending}
          className="border border-brand-500 bg-brand-500 text-white"
        />
      }
    >
      <div className="space-y-8">
        {/* Market Opportunity */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Market Opportunity</h2>
            {generateMarketMut.isPending && (
              <div className="flex items-center gap-2 text-sm text-fg-muted">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Generating…
              </div>
            )}
          </div>

          {isAnalysesLoading ? (
            <div className="grid md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => <div key={i} className="bn-shimmer h-40 rounded-2xl border border-border" />)}
            </div>
          ) : !latestAnalysis ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-brand-500/20 grid place-items-center mb-4">
                  <Target className="h-8 w-8 text-cyan-500 opacity-60" />
                </div>
                <p className="font-medium text-fg-muted">No market analysis yet</p>
                <p className="text-sm text-fg-subtle mt-1 max-w-xs">Click "Generate Analysis" in the header to AI-generate your market opportunity score.</p>
              </CardContent>
            </Card>
          ) : (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid md:grid-cols-3 gap-4">
              {/* Score card */}
              <Card className="md:col-span-1 overflow-hidden">
                <div className="aurora" />
                <CardHeader className="relative">
                  <div className="flex items-center justify-between">
                    <CardTitle>Opportunity Score</CardTitle>
                    <Badge tone="brand">AI Estimate</Badge>
                  </div>
                </CardHeader>
                <CardContent className="relative flex flex-col items-center justify-center py-6">
                  <div className="text-6xl font-bold tracking-tight text-brand-600 dark:text-brand-300">
                    <AnimatedNumber value={latestAnalysis.opportunity_score} />
                    <span className="text-2xl text-fg-muted">/100</span>
                  </div>
                  <div className="mt-4 w-full h-1.5 rounded-full bg-bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${latestAnalysis.opportunity_score}%` }}
                      transition={{ duration: 1.1, ease: [0.32, 0.72, 0, 1] }}
                      className="h-full bg-gradient-to-r from-cyan-500 to-brand-500"
                    />
                  </div>
                  <p className="text-sm text-fg-muted mt-3 text-center">Based on market size, pricing, and adoption barriers.</p>
                </CardContent>
              </Card>

              {/* Insight card */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Analysis Insights</CardTitle>
                  <CardDescription>Generated on {new Date(latestAnalysis.created_at).toLocaleDateString()}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { label: 'Target Customer', value: latestAnalysis.target_customer },
                    { label: 'Customer Pain', value: latestAnalysis.customer_pain },
                    { label: 'Market Size Assumptions', value: latestAnalysis.market_size_assumption },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <div className="text-xs font-semibold text-fg-muted uppercase tracking-wider mb-1">{label}</div>
                      <p className="text-sm">{value || 'Not specified'}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </section>

        {/* Personas */}
        <ScrollReveal>
          <section className="space-y-4 pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Users className="h-5 w-5 text-brand-500" />
                  Customer Personas
                </h2>
                <p className="text-sm text-fg-muted">Who are you building this for?</p>
              </div>
              <Button
                onClick={() => generatePersonasMut.mutate()}
                disabled={generatePersonasMut.isPending}
                variant={personas?.length ? 'outline' : 'primary'}
              >
                {generatePersonasMut.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {personas?.length ? 'Generate More' : 'Generate Personas'}
              </Button>
            </div>

            {isPersonasLoading ? (
              <div className="grid md:grid-cols-3 gap-4">
                {[1, 2].map((i) => <div key={i} className="bn-shimmer h-52 rounded-2xl border border-border" />)}
              </div>
            ) : !personas?.length ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-fuchsia-500/20 to-brand-500/20 grid place-items-center mb-4">
                    <Users className="h-8 w-8 text-fuchsia-500 opacity-60" />
                  </div>
                  <p className="font-medium text-fg-muted">No customer personas yet</p>
                  <p className="text-sm text-fg-subtle mt-1 max-w-xs">Generate AI personas to better understand your target audience.</p>
                </CardContent>
              </Card>
            ) : (
              <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {personas.map((p) => (
                  <StaggerItem key={p.id}>
                    <Card className="h-full flex flex-col hover:-translate-y-0.5 transition-transform">
                      <CardHeader className="pb-3 border-b">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-brand-500 to-violet-500 grid place-items-center text-white font-bold text-sm shrink-0">
                            {p.name.slice(0, 1)}
                          </div>
                          <div>
                            <CardTitle className="text-base">{p.name}</CardTitle>
                            <CardDescription>{p.occupation} · {p.age_range}</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4 flex-1 space-y-3">
                        {[
                          { label: 'Goals', value: p.goals, color: '' },
                          { label: 'Pain Points', value: p.pain_points, color: 'text-danger' },
                          { label: 'Motivation', value: p.buying_motivation, color: '' },
                        ].map(({ label, value, color }) => (
                          <div key={label}>
                            <div className="text-xs font-semibold text-fg-muted uppercase mb-1">{label}</div>
                            <p className={`text-sm ${color}`}>{value}</p>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </section>
        </ScrollReveal>

        <div className="flex items-center gap-2 text-xs text-fg-muted">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>AI estimates and personas are generated based on your startup description and may not reflect absolute reality.</span>
        </div>
      </div>
    </PremiumPageShell>
  )
}
