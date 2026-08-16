import { useState } from 'react'
import { motion } from 'framer-motion'
import { Lightbulb, Sparkles, AlertTriangle, ArrowRight } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'
import { AIOrb } from '@/components/ui/ai-orb'
import { StaggerContainer, StaggerItem } from '@/components/ui/stagger-container'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'
import { cn } from '@/lib/utils'

type IdeaResp = {
  overall_score: number
  problem_strength: number
  market_potential: number
  competition: number
  differentiation: number
  monetization: number
  scalability: number
  execution_difficulty: number
  explanation: Record<string, string>
  recommendations: string[]
  is_estimate: boolean
  model?: string
  warning?: string
}

const DIMENSIONS: {
  key: keyof Pick<IdeaResp, 'problem_strength' | 'market_potential' | 'competition' | 'differentiation' | 'monetization' | 'scalability' | 'execution_difficulty'>
  label: string
  accent: string
}[] = [
  { key: 'problem_strength',    label: 'Problem Strength',    accent: 'from-brand-500 to-violet-500' },
  { key: 'market_potential',    label: 'Market Potential',    accent: 'from-cyan-500 to-brand-500' },
  { key: 'competition',         label: 'Competition',         accent: 'from-fuchsia-500 to-brand-500' },
  { key: 'differentiation',     label: 'Differentiation',     accent: 'from-emerald-500 to-brand-500' },
  { key: 'monetization',        label: 'Monetization',        accent: 'from-amber-500 to-brand-500' },
  { key: 'scalability',         label: 'Scalability',         accent: 'from-rose-500 to-brand-500' },
  { key: 'execution_difficulty',label: 'Execution Difficulty',accent: 'from-violet-500 to-brand-500' },
]

function scoreColor(v: number) {
  if (v >= 75) return 'text-success'
  if (v >= 50) return 'text-brand-500'
  if (v >= 25) return 'text-warning'
  return 'text-danger'
}

function barColor(v: number) {
  if (v >= 75) return 'bg-success'
  if (v >= 50) return 'bg-brand-500'
  if (v >= 25) return 'bg-warning'
  return 'bg-danger'
}

/** Animated SVG radial ring for the overall score */
function ScoreRing({ value }: { value: number }) {
  const r = 52
  const circ = 2 * Math.PI * r
  const pct = value / 100

  return (
    <div className="relative grid place-items-center" style={{ width: 140, height: 140 }}>
      <svg width={140} height={140} className="-rotate-90">
        <circle cx={70} cy={70} r={r} fill="none" stroke="rgb(var(--bg-muted))" strokeWidth={10} />
        <motion.circle
          cx={70} cy={70} r={r} fill="none"
          stroke="rgb(var(--brand-500))"
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={`${pct * circ} ${circ}`}
          initial={{ strokeDasharray: `0 ${circ}` }}
          animate={{ strokeDasharray: `${pct * circ} ${circ}` }}
          transition={{ duration: 1.2, ease: [0.32, 0.72, 0, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div>
          <div className="text-3xl font-bold tracking-tight text-center">
            <AnimatedNumber value={value} />
          </div>
          <div className="text-xs text-fg-muted text-center">/100</div>
        </div>
      </div>
    </div>
  )
}

export default function IdeaPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const [result, setResult] = useState<IdeaResp | null>(null)

  const mut = useMutation({
    mutationFn: async () =>
      (await api.post<IdeaResp>('/api/ai/idea/analyze', { startup_id: startupId!, idea_text: text })).data,
    onSuccess: (data) => {
      setResult(data)
      qc.invalidateQueries({ queryKey: ['overview'] })
      toast.success('Idea analysed')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Analysis failed'),
  })

  if (!startupId) {
    return (
      <PremiumPageShell
        icon={<Lightbulb className="h-6 w-6" />}
        title="Idea Analyzer"
        description="Describe your idea. The AI scores 7 dimensions and explains each."
      >
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to analyse ideas against it.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  return (
    <PremiumPageShell
      icon={<Lightbulb className="h-6 w-6" />}
      title="Idea Analyzer"
      description="Describe your idea. The AI scores 7 dimensions and explains each."
      accent="brand"
      actions={
        mut.isPending ? (
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <AIOrb state="analyzing" size={36} interactive={false} />
            <span>Analyzing…</span>
          </div>
        ) : result ? (
          <Badge tone="brand">AI estimate</Badge>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {/* Input card */}
        <Card>
          <CardHeader>
            <CardTitle>Your idea</CardTitle>
            <CardDescription>10–5000 characters. Be specific about who you serve and how.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Idea description">
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g. An AI platform that helps small local businesses predict inventory requirements."
                minLength={10}
                maxLength={5000}
              />
            </Field>
            <div className="flex items-center justify-between">
              <span className="text-xs text-fg-muted">{text.length}/5000</span>
              <InteractiveHoverButton
                text={mut.isPending ? 'Analyzing…' : 'Analyze Idea'}
                onClick={() => mut.mutate()}
                disabled={text.length < 10 || mut.isPending}
                className="border border-brand-500 bg-brand-500 text-white"
              />
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
            className="space-y-6"
          >
            {/* Overall score */}
            <Card className="overflow-hidden">
              <div className="aurora" />
              <CardContent className="relative pt-6 pb-6">
                <div className="flex flex-col md:flex-row items-center gap-8">
                  <ScoreRing value={result.overall_score} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="text-lg font-semibold">Overall Idea Score</div>
                      <Badge tone="brand">AI estimate</Badge>
                    </div>
                    <p className="text-sm text-fg-muted">
                      {result.warning ? `AI fallback used (${result.warning}). ` : ''}
                      {result.model ? `Model: ${result.model}. ` : ''}
                      Higher is better — a weighted sum of 7 dimensions below.
                    </p>
                    <p className="mt-2 text-xs text-fg-subtle">Use the recommendations below to figure out what to improve.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dimension cards */}
            <StaggerContainer className="grid md:grid-cols-2 gap-4">
              {DIMENSIONS.map(({ key, label, accent }) => {
                const v = result[key]
                return (
                  <StaggerItem key={key}>
                    <Card className="h-full group hover:-translate-y-0.5 transition-transform">
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className={cn('h-2 w-2 rounded-full bg-gradient-to-r', accent)} />
                            <div className="font-medium text-sm">{label}</div>
                          </div>
                          <div className={cn('text-xl font-bold tabular-nums', scoreColor(v))}>
                            <AnimatedNumber value={v} />
                            <span className="text-xs font-normal text-fg-muted">/100</span>
                          </div>
                        </div>
                        <div className="h-1.5 rounded-full bg-bg-muted overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${v}%` }}
                            transition={{ duration: 0.9, ease: [0.32, 0.72, 0, 1], delay: 0.1 }}
                            className={cn('h-full rounded-full', barColor(v))}
                          />
                        </div>
                        <p className="mt-3 text-sm text-fg-muted leading-relaxed">
                          {result.explanation?.[key] || 'No explanation provided.'}
                        </p>
                      </CardContent>
                    </Card>
                  </StaggerItem>
                )
              })}
            </StaggerContainer>

            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-500" />
                  Recommended Next Steps
                </CardTitle>
                <CardDescription>Based on the analysis above.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {result.recommendations.map((r, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 * i, duration: 0.35 }}
                      className="flex gap-3"
                    >
                      <span className="h-6 w-6 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 grid place-items-center text-xs font-semibold shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-sm leading-relaxed">{r}</span>
                    </motion.li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            {/* Disclaimer */}
            <div className="flex items-center gap-2 text-xs text-fg-muted">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>AI estimates are heuristic, not verified market data. Validate with real users.</span>
            </div>
          </motion.div>
        )}

        {/* Loading state */}
        {mut.isPending && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 gap-6"
          >
            <AIOrb state="analyzing" size={180} interactive={false} label="Analyzing your idea…" />
            <div className="text-center space-y-1">
              <div className="text-sm font-medium">AI is scoring 7 dimensions…</div>
              <div className="text-xs text-fg-muted">Mapping market potential, differentiation, and more</div>
            </div>
          </motion.div>
        )}
      </div>
    </PremiumPageShell>
  )
}
