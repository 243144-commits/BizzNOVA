import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Scale, CheckCircle2, Circle, Plus, Trash2, Sparkles, Briefcase,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type LegalItem = {
  id: number
  category: string
  title: string
  description?: string | null
  is_completed: number
}

const CATEGORY_LABELS: Record<string, string> = {
  registration: 'Registration',
  ip: 'Intellectual Property',
  contracts: 'Contracts',
  compliance: 'Compliance',
  funding: 'Funding & Equity',
}

const CATEGORY_ORDER = ['registration', 'ip', 'contracts', 'compliance', 'funding']

export default function LegalPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()

  const { data: items } = useQuery({
    queryKey: ['legal-items', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<LegalItem[]>(`/api/legal/startup/${startupId}`)).data,
  })

  const seedMut = useMutation({
    mutationFn: async () => (await api.post(`/api/legal/startup/${startupId}/seed-defaults`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['legal-items', startupId] })
      toast.success('Default checklist loaded')
    },
  })

  const [showForm, setShowForm] = useState(false)
  const [cat, setCat] = useState('registration')
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startupId) return
    try {
      await api.post(`/api/legal/startup/${startupId}`, {
        category: cat,
        title,
        description: desc || null,
      })
      qc.invalidateQueries({ queryKey: ['legal-items', startupId] })
      toast.success('Added')
      setTitle(''); setDesc(''); setShowForm(false)
    } catch (err: any) {
      toast.error('Failed to add')
    }
  }

  const toggle = async (item: LegalItem) => {
    try {
      await api.patch(`/api/legal/${item.id}`, { is_completed: item.is_completed ? 0 : 1 })
      qc.invalidateQueries({ queryKey: ['legal-items', startupId] })
    } catch (err) {
      toast.error('Failed to update')
    }
  }

  const remove = async (id: number) => {
    try {
      await api.delete(`/api/legal/${id}`)
      qc.invalidateQueries({ queryKey: ['legal-items', startupId] })
    } catch (err) {
      toast.error('Failed to delete')
    }
  }

  if (!startupId) {
    return (
      <PremiumPageShell icon={<Scale className="h-6 w-6" />} title="Legal Checklist" description="Stay compliant without paying a lawyer up front." accent="amber">
        <Card>
          <CardHeader>
            <CardTitle>No active startup</CardTitle>
            <CardDescription>Create a startup first to manage legal checklist.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  const grouped = (items || []).reduce<Record<string, LegalItem[]>>((acc, it) => {
    acc[it.category] = acc[it.category] || []
    acc[it.category].push(it)
    return acc
  }, {})

  const total = items?.length || 0
  const done = items?.filter(i => i.is_completed).length || 0
  const pct = total ? Math.round((done / total) * 100) : 0

  return (
    <PremiumPageShell
      icon={<Scale className="h-6 w-6" />}
      title="Legal Checklist"
      description="Stay compliant without paying a lawyer up front."
      accent="amber"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => seedMut.mutate()} disabled={seedMut.isPending}>
            <Sparkles className="h-4 w-4" /> Load Defaults
          </Button>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="h-4 w-4" /> Add Item
          </Button>
        </div>
      }
    >
      <div className="space-y-8">

      {/* Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="font-semibold">Overall progress</h2>
              <p className="text-sm text-fg-muted">{done} of {total} items completed</p>
            </div>
            <Badge tone={pct >= 70 ? 'success' : pct >= 30 ? 'brand' : 'warning'}>{pct}%</Badge>
          </div>
          <div className="h-2 bg-bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </CardContent>
      </Card>

      {showForm && (
        <Card>
          <CardContent className="pt-4">
            <form onSubmit={create} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cat}
                  onChange={e => setCat(e.target.value)}
                  className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <input
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Title (e.g. File a provisional patent)"
                  className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <textarea
                value={desc}
                onChange={e => setDesc(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <div className="flex justify-end">
                <Button type="submit">Save</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {total === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-fg-muted">
            <Briefcase className="h-12 w-12 mb-3 opacity-20" />
            <p>Your legal checklist is empty.</p>
            <p className="text-sm mt-1">Click "Load Defaults" to bootstrap a starter list, or add your own.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {CATEGORY_ORDER.filter(c => grouped[c]?.length).map((cat, idx) => (
            <motion.section
              key={cat}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="space-y-2"
            >
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Badge tone="brand">{CATEGORY_LABELS[cat]}</Badge>
                <span className="text-xs text-fg-muted">
                  {grouped[cat].filter(i => i.is_completed).length}/{grouped[cat].length} done
                </span>
              </h2>
              <div className="space-y-2">
                {grouped[cat].map(item => (
                  <Card key={item.id} className={item.is_completed ? 'opacity-70' : ''}>
                    <CardContent className="pt-4 flex items-start gap-3">
                      <button onClick={() => toggle(item)} className="mt-0.5 shrink-0">
                        {item.is_completed
                          ? <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          : <Circle className="h-5 w-5 text-fg-subtle hover:text-brand-500" />}
                      </button>
                      <div className="flex-1">
                        <div className={`font-medium text-sm ${item.is_completed ? 'line-through text-fg-muted' : ''}`}>
                          {item.title}
                        </div>
                        {item.description && <p className="text-xs text-fg-muted mt-1">{item.description}</p>}
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => remove(item.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </motion.section>
          ))}
        </div>
      )}
      </div>
    </PremiumPageShell>
  )
}
