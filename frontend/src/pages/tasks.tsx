import { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckSquare, Plus, Trash2, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'
import { cn, formatDate } from '@/lib/utils'

type Task = {
  id: number; title: string; description?: string | null
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  status: 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED'
  deadline?: string | null
  created_at: string
}

const STATUSES: Task['status'][] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED']
const PRIORITIES: Task['priority'][] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

function StatusTone(s: Task['status']) {
  return s === 'COMPLETED' ? 'success' : s === 'BLOCKED' ? 'danger' : s === 'IN_PROGRESS' ? 'brand' : 'neutral'
}
function PriorityTone(p: Task['priority']) {
  return p === 'CRITICAL' ? 'danger' : p === 'HIGH' ? 'warning' : p === 'MEDIUM' ? 'brand' : 'neutral'
}

export default function TasksPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState<{ title: string; description: string; priority: Task['priority']; deadline: string }>({
    title: '', description: '', priority: 'MEDIUM', deadline: '',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['tasks', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<Task[]>(`/api/tasks/startup/${startupId}`)).data,
  })

  const create = useMutation({
    mutationFn: async () =>
      api.post<Task>(`/api/tasks/startup/${startupId}`, {
        ...form,
        deadline: form.deadline || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', startupId] })
      qc.invalidateQueries({ queryKey: ['overview'] })
      setForm({ title: '', description: '', priority: 'MEDIUM', deadline: '' })
      setShowNew(false)
      toast.success('Task created')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed'),
  })

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: Partial<Task> }) =>
      api.patch<Task>(`/api/tasks/${id}`, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', startupId] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })

  const del = useMutation({
    mutationFn: async (id: number) => api.delete(`/api/tasks/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', startupId] })
      qc.invalidateQueries({ queryKey: ['overview'] })
      toast.success('Deleted')
    },
  })

  if (!startupId) {
    return (
      <PremiumPageShell icon={<CheckSquare className="h-6 w-6" />} title="Tasks" description="Organise execution. AI will suggest priorities." accent="emerald">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create or select a startup first.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  const grouped = STATUSES.reduce<Record<Task['status'], Task[]>>((acc, s) => {
    acc[s] = (data || []).filter((t) => t.status === s)
    return acc
  }, { TODO: [], IN_PROGRESS: [], BLOCKED: [], COMPLETED: [] })

  return (
    <PremiumPageShell
      icon={<CheckSquare className="h-6 w-6" />}
      title="Tasks"
      description="Organise execution. AI will suggest priorities."
      accent="emerald"
      actions={
        <Button onClick={() => setShowNew((s) => !s)}>
          <Plus className="h-4 w-4" /> {showNew ? 'Cancel' : 'New task'}
        </Button>
      }
    >
      <div className="space-y-6">

      {showNew && (
        <Card>
          <CardHeader>
            <CardTitle>New task</CardTitle>
            <CardDescription>Be specific. Shorter, concrete tasks ship faster.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label="Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Interview 5 shop owners" />
            </Field>
            <Field label="Description">
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priority">
                <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Task['priority'] })}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </Select>
              </Field>
              <Field label="Deadline">
                <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button onClick={() => create.mutate()} disabled={!form.title || create.isPending}>
                {create.isPending ? 'Saving…' : 'Add task'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="grid md:grid-cols-4 gap-4">
          {[1,2,3,4].map((i) => <div key={i} className="bn-shimmer h-32 rounded-2xl border border-border" />)}
        </div>
      ) : (
        <div className="grid md:grid-cols-4 gap-4">
          {STATUSES.map((s) => (
            <div key={s} className="rounded-2xl border border-border bg-bg-subtle/40 p-3">
              <div className="flex items-center justify-between mb-2 px-1">
                <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">{s.replace('_', ' ')}</div>
                <Badge tone={StatusTone(s)}>{grouped[s].length}</Badge>
              </div>
              <div className="space-y-2">
                {grouped[s].length === 0 ? (
                  <div className="text-xs text-fg-subtle text-center py-6">No tasks</div>
                ) : (
                  grouped[s].map((t) => (
                    <Card key={t.id}>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-medium text-sm leading-snug">{t.title}</div>
                          <button onClick={() => del.mutate(t.id)} className="text-fg-subtle hover:text-danger">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {t.description && <p className="text-xs text-fg-muted line-clamp-3">{t.description}</p>}
                        <div className="flex items-center justify-between">
                          <div className="flex gap-1">
                            <Badge tone={PriorityTone(t.priority)}>{t.priority}</Badge>
                            {t.deadline && <span className="text-[10px] text-fg-subtle">{formatDate(t.deadline)}</span>}
                          </div>
                          <Select
                            value={t.status}
                            onChange={(e) => update.mutate({ id: t.id, patch: { status: e.target.value as Task['status'] } })}
                            className="h-7 text-xs"
                          >
                            {STATUSES.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </PremiumPageShell>
  )
}
