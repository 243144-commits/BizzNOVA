import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

const STAGES = ['IDEA', 'VALIDATION', 'MVP', 'EARLY_TRACTION', 'GROWTH', 'SCALE'] as const

type Payload = {
  name: string
  one_line_idea: string
  problem: string
  solution: string
  target_customers: string
  industry: string
  location: string
  business_model: string
  expected_pricing: string
  stage: typeof STAGES[number]
  team_size: number
  estimated_budget: number
  current_funding: number
  product_status: string
}

export default function NewStartupPage() {
  const navigate = useNavigate()
  const setActive = useActiveStartup((s) => s.setStartupId)
  const qc = useQueryClient()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState<Payload>({
    name: '',
    one_line_idea: '',
    problem: '',
    solution: '',
    target_customers: '',
    industry: '',
    location: '',
    business_model: 'SaaS',
    expected_pricing: '',
    stage: 'IDEA',
    team_size: 1,
    estimated_budget: 0,
    current_funding: 0,
    product_status: 'Not started',
  })

  const mut = useMutation({
    mutationFn: async () => (await api.post<{ id: number }>('/api/startups/', form)).data,
    onSuccess: (data) => {
      setActive(data.id)
      qc.invalidateQueries({ queryKey: ['my-startups'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
      toast.success('Startup created!')
      navigate('/')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to create startup'),
  })

  const update = <K extends keyof Payload>(k: K, v: Payload[K]) => setForm((f) => ({ ...f, [k]: v }))

  const stepValid = (() => {
    if (step === 0) return form.name.trim() && form.one_line_idea.trim()
    if (step === 1) return form.problem.trim() && form.solution.trim()
    return true
  })()

  return (
    <PremiumPageShell
      icon={null}
      title="Create your startup"
      description={`Step ${step + 1} of 3 — we use this to power every AI analysis.`}
      accent="brand"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded ${i <= step ? 'bg-brand-500' : 'bg-bg-muted'}`}
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {step === 0 && 'The basics'}
            {step === 1 && 'Problem & solution'}
            {step === 2 && 'Stage & resources'}
          </CardTitle>
          <CardDescription>
            {step === 0 && 'A clear name and a one-line pitch.'}
            {step === 1 && 'Be specific. The AI uses this to score your idea.'}
            {step === 2 && 'Help us understand where you are right now.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {step === 0 && (
            <>
              <Field label="Startup name" required>
                <Input
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  placeholder="StockPilot"
                />
              </Field>
              <Field label="One-line idea" required hint="A single sentence that explains what you do.">
                <Input
                  value={form.one_line_idea}
                  onChange={(e) => update('one_line_idea', e.target.value)}
                  placeholder="AI inventory forecasting for local retail shops."
                />
              </Field>
            </>
          )}
          {step === 1 && (
            <>
              <Field label="Problem" required>
                <Textarea
                  value={form.problem}
                  onChange={(e) => update('problem', e.target.value)}
                  placeholder="What painful problem does your customer face?"
                />
              </Field>
              <Field label="Solution" required>
                <Textarea
                  value={form.solution}
                  onChange={(e) => update('solution', e.target.value)}
                  placeholder="What do you build to solve it?"
                />
              </Field>
              <Field label="Target customers">
                <Input
                  value={form.target_customers}
                  onChange={(e) => update('target_customers', e.target.value)}
                  placeholder="Small retail shop owners in India"
                />
              </Field>
            </>
          )}
          {step === 2 && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Industry">
                <Input value={form.industry} onChange={(e) => update('industry', e.target.value)} placeholder="Retail Tech" />
              </Field>
              <Field label="Location">
                <Input value={form.location} onChange={(e) => update('location', e.target.value)} placeholder="India" />
              </Field>
              <Field label="Business model">
                <Select value={form.business_model} onChange={(e) => update('business_model', e.target.value)}>
                  {['SaaS', 'Marketplace', 'Subscription', 'Freemium', 'B2B', 'B2C', 'B2B2C', 'Licensing', 'Advertising', 'Transaction fee'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Stage">
                <Select
                  value={form.stage}
                  onChange={(e) => update('stage', e.target.value as typeof STAGES[number])}
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Team size">
                <Input
                  type="number"
                  min={1}
                  value={form.team_size}
                  onChange={(e) => update('team_size', Number(e.target.value) || 1)}
                />
              </Field>
              <Field label="Estimated budget (₹)">
                <Input
                  type="number"
                  min={0}
                  value={form.estimated_budget}
                  onChange={(e) => update('estimated_budget', Number(e.target.value) || 0)}
                />
              </Field>
              <Field label="Current funding (₹)">
                <Input
                  type="number"
                  min={0}
                  value={form.current_funding}
                  onChange={(e) => update('current_funding', Number(e.target.value) || 0)}
                />
              </Field>
              <Field label="Expected pricing">
                <Input
                  value={form.expected_pricing}
                  onChange={(e) => update('expected_pricing', e.target.value)}
                  placeholder="₹999/month"
                />
              </Field>
              <Field label="Product status" hint="e.g. 'Not started', 'In development', 'MVP live'">
                <Input
                  value={form.product_status}
                  onChange={(e) => update('product_status', e.target.value)}
                />
              </Field>
            </div>
          )}

          <div className="flex items-center justify-between pt-3">
            <Button
              variant="outline"
              onClick={() => (step === 0 ? navigate('/startups') : setStep((s) => s - 1))}
            >
              {step === 0 ? 'Cancel' : 'Back'}
            </Button>
            {step < 2 ? (
              <Button onClick={() => setStep((s) => s + 1)} disabled={!stepValid}>
                Continue
              </Button>
            ) : (
              <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
                {mut.isPending ? 'Creating…' : 'Create startup'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      </div>
    </PremiumPageShell>
  )
}
