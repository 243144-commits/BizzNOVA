import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { MessageCircle, Users, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useAuth } from '@/store/auth'

type Mentor = { id: number; full_name?: string | null; bio?: string | null; industry?: string | null; expertise: string[]; years_experience: number }
type Investor = { id: number; full_name?: string | null; bio?: string | null; firm_name?: string | null; investment_range_min: number; investment_range_max: number; preferred_stages: string[]; preferred_industries: string[] }
type Founder = { id: number; full_name?: string | null; email: string }
type Connection = { id: number; requester_id: number; receiver_id: number; status: 'PENDING' | 'ACCEPTED' | 'REJECTED'; message?: string | null; created_at: string }

export default function NetworkPage() {
  const qc = useQueryClient()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'founders' | 'mentors' | 'investors'>('all')
  const [connectTarget, setConnectTarget] = useState<{ id: number; name: string } | null>(null)
  const [connMessage, setConnMessage] = useState('')

  const { data: mentors } = useQuery({
    queryKey: ['mentors-net'],
    queryFn: async () => (await api.get<Mentor[]>('/api/team/mentors')).data,
  })

  const { data: investors } = useQuery({
    queryKey: ['investors-net'],
    queryFn: async () => (await api.get<Investor[]>('/api/team/investors')).data,
  })

  // Founders — we don't expose a public endpoint, so build from connections (people connected to me).
  const { data: connections } = useQuery({
    queryKey: ['net-connections'],
    queryFn: async () => (await api.get<Connection[]>('/api/team/connections')).data,
  })

  const sendMut = useMutation({
    mutationFn: async () => (await api.post('/api/team/connections', {
      receiver_id: connectTarget!.id,
      message: connMessage,
    })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['net-connections'] })
      toast.success('Connection sent')
      setConnectTarget(null); setConnMessage('')
    },
    onError: () => toast.error('Failed'),
  })

  // Build directory
  const directory: { id: number; name: string; sub: string; type: 'founder' | 'mentor' | 'investor' }[] = []
  // Add unique people I've connected to as a rough founders list.
  const seen = new Set<number>()
  connections?.forEach(c => {
    [c.requester_id, c.receiver_id].forEach(id => {
      if (id !== user?.id && !seen.has(id)) {
        seen.add(id)
        directory.push({ id, name: `User #${id}`, sub: 'Founder', type: 'founder' })
      }
    })
  })
  mentors?.forEach(m => {
    if (!seen.has(m.id)) {
      seen.add(m.id)
      directory.push({ id: m.id, name: m.full_name || `Mentor #${m.id}`, sub: m.industry || 'Mentor', type: 'mentor' })
    }
  })
  investors?.forEach(inv => {
    if (!seen.has(inv.id)) {
      seen.add(inv.id)
      directory.push({ id: inv.id, name: inv.full_name || `Investor #${inv.id}`, sub: inv.firm_name || 'Investor', type: 'investor' })
    }
  })

  const filtered = directory.filter(d => {
    if (filter !== 'all' && d.type !== filter.slice(0, -1) as any) return false
    if (search && !d.name.toLowerCase().includes(search.toLowerCase()) && !d.sub.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <PremiumPageShell
      icon={<MessageCircle className="h-6 w-6" />}
      title="Network"
      description="Find founders, mentors, and investors."
      accent="fuchsia"
    >
      <div className="space-y-8">

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 bg-bg border border-border rounded-lg px-3 h-9 flex-1 max-w-md">
          <Search className="h-4 w-4 text-fg-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or role…"
            className="bg-transparent outline-none w-full text-sm"
          />
        </div>
        {(['all', 'founders', 'mentors', 'investors'] as const).map(f => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? 'primary' : 'outline'}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </Button>
        ))}
      </div>

      {connectTarget && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connect with {connectTarget.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); sendMut.mutate() }} className="space-y-3">
              <textarea
                value={connMessage}
                onChange={e => setConnMessage(e.target.value)}
                placeholder="Brief intro…"
                rows={3}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setConnectTarget(null)}>Cancel</Button>
                <Button type="submit">Send Request</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!filtered.length ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-fg-muted">
            <Users className="h-12 w-12 mb-3 opacity-20" />
            <p>No matching people yet.</p>
            <p className="text-sm mt-1">Try a different filter or invite someone to join BizzNova.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.02 }}
            >
              <Card>
                <CardContent className="pt-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm">{p.name}</div>
                      <div className="text-xs text-fg-muted">{p.sub}</div>
                    </div>
                    <Badge tone={p.type === 'mentor' ? 'brand' : p.type === 'investor' ? 'success' : 'neutral'}>
                      {p.type}
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => setConnectTarget({ id: p.id, name: p.name })}
                  >
                    Connect
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
      </div>
    </PremiumPageShell>
  )
}
