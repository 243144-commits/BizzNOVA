import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Trophy, Calendar, Plus, Send, Award } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'
import { useAuth } from '@/store/auth'

type Competition = {
  id: number
  title: string
  description?: string | null
  category?: string | null
  deadline?: string | null
  prize?: string | null
  is_active: number
}

type Entry = {
  id: number
  competition_id: number
  startup_id: number
  submission_text?: string | null
  created_at: string
}

type LeaderRow = {
  entry_id: number
  startup_id: number
  startup_name?: string | null
  total_score: number
  innovation_score: number
  problem_score: number
  market_score: number
  execution_score: number
  business_model_score: number
}

export default function CompetitionsPage() {
  const qc = useQueryClient()
  const { user } = useAuth()
  const startupId = useActiveStartup((s) => s.startupId)

  const { data: comps } = useQuery({
    queryKey: ['competitions'],
    queryFn: async () => (await api.get<Competition[]>('/api/competitions')).data,
  })

  const [selectedComp, setSelectedComp] = useState<number | null>(null)
  const { data: leaderboard } = useQuery({
    queryKey: ['leaderboard', selectedComp],
    enabled: !!selectedComp,
    queryFn: async () => (await api.get<LeaderRow[]>(`/api/competitions/${selectedComp}/leaderboard`)).data,
  })

  const enterMut = useMutation({
    mutationFn: async ({ compId, submission }: { compId: number; submission: string }) => {
      if (!startupId) throw new Error('No active startup')
      return (await api.post(`/api/competitions/${compId}/enter?startup_id=${startupId}&submission_text=${encodeURIComponent(submission)}`)).data
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['leaderboard', vars.compId] })
      toast.success('Entered competition')
    },
    onError: (e: any) => toast.error(e?.message || 'Failed to enter'),
  })

  const [submissionDrafts, setSubmissionDrafts] = useState<Record<number, string>>({})

  // Admin: create competition
  const [showCreate, setShowCreate] = useState(false)
  const [cTitle, setCTitle] = useState('')
  const [cDesc, setCDesc] = useState('')
  const [cCat, setCCat] = useState('AI')
  const [cPrize, setCPrize] = useState('')
  const [cDeadline, setCDeadline] = useState('')

  const createMut = useMutation({
    mutationFn: async () => (await api.post('/api/competitions', {
      title: cTitle,
      description: cDesc,
      category: cCat,
      prize: cPrize,
      deadline: cDeadline ? new Date(cDeadline).toISOString() : null,
    })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['competitions'] })
      toast.success('Competition created')
      setShowCreate(false); setCTitle(''); setCDesc(''); setCPrize(''); setCDeadline('')
    },
    onError: () => toast.error('Failed to create'),
  })

  return (
    <PremiumPageShell
      icon={<Trophy className="h-6 w-6" />}
      title="Competitions"
      description="Pitch your startup and win prizes, feedback, and visibility."
      accent="amber"
      actions={
        user?.role === 'ADMIN' ? (
          <Button onClick={() => setShowCreate(!showCreate)}>
            <Plus className="h-4 w-4" /> New Competition
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-8">

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create competition</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); createMut.mutate() }} className="grid md:grid-cols-2 gap-3">
              <input
                required value={cTitle} onChange={e => setCTitle(e.target.value)}
                placeholder="Title"
                className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={cCat} onChange={e => setCCat(e.target.value)}
                className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              >
                <option value="AI">AI</option>
                <option value="Student">Student</option>
                <option value="Sustainable">Sustainable</option>
                <option value="Fintech">Fintech</option>
                <option value="Health">Health</option>
                <option value="General">General</option>
              </select>
              <input
                type="date" value={cDeadline} onChange={e => setCDeadline(e.target.value)}
                className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <input
                value={cPrize} onChange={e => setCPrize(e.target.value)}
                placeholder="Prize (e.g. $25k + mentorship)"
                className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                value={cDesc} onChange={e => setCDesc(e.target.value)} rows={2}
                placeholder="Description"
                className="md:col-span-2 bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <div className="md:col-span-2 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit" disabled={createMut.isPending}>Create</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Competitions list */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Active competitions</h2>
          {!comps?.length ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-8 text-fg-muted">
                <Trophy className="h-10 w-10 mb-2 opacity-20" />
                <p className="text-sm">No competitions live.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {comps.map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card className={selectedComp === c.id ? 'border-brand-500' : ''}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base">{c.title}</CardTitle>
                          {c.description && <CardDescription className="text-xs mt-1">{c.description}</CardDescription>}
                        </div>
                        {c.category && <Badge tone="brand">{c.category}</Badge>}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-3">
                      <div className="flex flex-wrap gap-2 text-xs text-fg-muted">
                        {c.prize && (
                          <span className="flex items-center gap-1"><Award className="h-3 w-3" /> {c.prize}</span>
                        )}
                        {c.deadline && (
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(c.deadline).toLocaleDateString()}</span>
                        )}
                      </div>
                      {startupId && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Short submission / pitch"
                            value={submissionDrafts[c.id] || ''}
                            onChange={e => setSubmissionDrafts({ ...submissionDrafts, [c.id]: e.target.value })}
                            className="flex-1 bg-bg border border-border rounded-lg px-3 py-1.5 text-xs"
                          />
                          <Button
                            size="sm"
                            onClick={() => enterMut.mutate({ compId: c.id, submission: submissionDrafts[c.id] || '' })}
                            disabled={!startupId}
                          >
                            <Send className="h-3 w-3" /> Enter
                          </Button>
                        </div>
                      )}
                      <Button size="sm" variant="outline" onClick={() => setSelectedComp(c.id)}>
                        View Leaderboard
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* Leaderboard */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Leaderboard</h2>
          {!selectedComp ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-8 text-fg-muted">
                <p className="text-sm">Pick a competition to see its leaderboard.</p>
              </CardContent>
            </Card>
          ) : !leaderboard?.length ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-8 text-fg-muted">
                <p className="text-sm">No entries yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((row, i) => (
                <Card key={row.entry_id}>
                  <CardContent className="pt-4 flex items-center gap-3">
                    <div className={`h-8 w-8 rounded-full grid place-items-center font-semibold text-sm ${
                      i === 0 ? 'bg-yellow-500 text-white' : i === 1 ? 'bg-slate-300 text-slate-900' : i === 2 ? 'bg-amber-700 text-white' : 'bg-bg-muted text-fg-muted'
                    }`}>
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">{row.startup_name || `Startup #${row.startup_id}`}</div>
                      <div className="text-xs text-fg-muted">
                        Inno {row.innovation_score} · Problem {row.problem_score} · Market {row.market_score} · Exec {row.execution_score} · BM {row.business_model_score}
                      </div>
                    </div>
                    <Badge tone="brand">{row.total_score}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
      </div>
    </PremiumPageShell>
  )
}
