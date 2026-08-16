import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Users, GraduationCap, Briefcase, Send, Plus, Trash2, Mail, CheckCircle2, X, Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'

type Mentor = {
  id: number
  full_name?: string | null
  bio?: string | null
  location?: string | null
  expertise: string[]
  industry?: string | null
  years_experience: number
  is_available: boolean
}

type Investor = {
  id: number
  full_name?: string | null
  bio?: string | null
  location?: string | null
  firm_name?: string | null
  investment_range_min: number
  investment_range_max: number
  preferred_industries: string[]
  preferred_stages: string[]
}

type Connection = {
  id: number
  requester_id: number
  receiver_id: number
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  message?: string | null
  created_at: string
}

type MentorRequest = {
  id: number
  founder_id: number
  mentor_id: number
  startup_id?: number | null
  topic?: string | null
  message?: string | null
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED'
  created_at: string
}

type Member = {
  id: number
  startup_id: number
  user_id: number
  role?: string | null
  is_cofounder: number
  user: { id: number; email: string; full_name?: string | null }
}

export default function TeamPage() {
  const startupId = useActiveStartup((s) => s.startupId)
  const qc = useQueryClient()
  const me = (() => {
    try {
      const raw = localStorage.getItem('bn_auth')
      return raw ? JSON.parse(raw).state?.user : null
    } catch { return null }
  })()

  const { data: mentors } = useQuery({
    queryKey: ['mentors'],
    queryFn: async () => (await api.get<Mentor[]>('/api/team/mentors')).data,
  })

  const { data: investors } = useQuery({
    queryKey: ['investors'],
    queryFn: async () => (await api.get<Investor[]>('/api/team/investors')).data,
  })

  const { data: connections } = useQuery({
    queryKey: ['connections'],
    queryFn: async () => (await api.get<Connection[]>('/api/team/connections')).data,
  })

  const { data: mentorRequests } = useQuery({
    queryKey: ['mentor-requests'],
    queryFn: async () => (await api.get<MentorRequest[]>('/api/team/mentor-requests')).data,
  })

  const { data: members } = useQuery({
    queryKey: ['startup-members', startupId],
    enabled: !!startupId,
    queryFn: async () => (await api.get<Member[]>(`/api/team/startup/${startupId}/members`)).data,
  })

  // ----- Mentor request form -----
  const [showReqForm, setShowReqForm] = useState(false)
  const [reqMentorId, setReqMentorId] = useState<number | null>(null)
  const [reqTopic, setReqTopic] = useState('')
  const [reqMessage, setReqMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reqMentorId) return
    setSubmitting(true)
    try {
      await api.post('/api/team/mentor-requests', {
        mentor_id: reqMentorId,
        startup_id: startupId,
        topic: reqTopic,
        message: reqMessage,
      })
      qc.invalidateQueries({ queryKey: ['mentor-requests'] })
      toast.success('Mentor request sent')
      setShowReqForm(false); setReqMentorId(null); setReqTopic(''); setReqMessage('')
    } catch (err: any) {
      toast.error('Failed to send request')
    } finally {
      setSubmitting(false)
    }
  }

  const updateMentorReq = async (id: number, status: string) => {
    try {
      await api.patch(`/api/team/mentor-requests/${id}?status=${status}`)
      qc.invalidateQueries({ queryKey: ['mentor-requests'] })
      toast.success(`Request ${status.toLowerCase()}`)
    } catch (err) { toast.error('Failed to update') }
  }

  // ----- Connection form -----
  const [showConnForm, setShowConnForm] = useState(false)
  const [connReceiverId, setConnReceiverId] = useState<number | null>(null)
  const [connMessage, setConnMessage] = useState('')

  const sendConnection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!connReceiverId) return
    try {
      await api.post('/api/team/connections', {
        receiver_id: connReceiverId,
        message: connMessage,
      })
      qc.invalidateQueries({ queryKey: ['connections'] })
      toast.success('Connection request sent')
      setShowConnForm(false); setConnReceiverId(null); setConnMessage('')
    } catch (err) { toast.error('Failed to send') }
  }

  const updateConnection = async (id: number, status: string) => {
    try {
      await api.patch(`/api/team/connections/${id}?status=${status}`)
      qc.invalidateQueries({ queryKey: ['connections'] })
      toast.success(`Connection ${status.toLowerCase()}`)
    } catch (err) { toast.error('Failed to update') }
  }

  // ----- Add member form -----
  const [showMemberForm, setShowMemberForm] = useState(false)
  const [memberEmail, setMemberEmail] = useState('')
  const [memberRole, setMemberRole] = useState('Engineer')
  const [memberCo, setMemberCo] = useState(0)

  const addMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startupId) return
    try {
      // Look up user by email — there's no user-search endpoint, so we use the investors/mentors
      // lists combined as our contact directory. Founders can use this for any registered user.
      const all = [...(mentors || []), ...(investors || [])]
      const target = all.find(u => (u as any).email === memberEmail)
      // If not found, try a different approach — we don't expose a user list, so just inform.
      if (!target) {
        toast.error('User not found in mentors/investors directory. Ask them to sign up first.')
        return
      }
      await api.post(`/api/team/startup/${startupId}/members`, {
        user_id: target.id,
        role: memberRole,
        is_cofounder: memberCo,
      })
      qc.invalidateQueries({ queryKey: ['startup-members', startupId] })
      toast.success('Member added')
      setShowMemberForm(false); setMemberEmail('')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to add member')
    }
  }

  const removeMember = async (id: number) => {
    try {
      await api.delete(`/api/team/startup/${startupId}/members/${id}`)
      qc.invalidateQueries({ queryKey: ['startup-members', startupId] })
    } catch (err) { toast.error('Failed to remove') }
  }

  const pendingInboundConns = connections?.filter(c => c.receiver_id === me?.id && c.status === 'PENDING') || []
  const outboundConns = connections?.filter(c => c.requester_id === me?.id) || []

  const pendingMentorReqs = mentorRequests?.filter(r =>
    (me?.role === 'MENTOR' ? r.mentor_id === me?.id : r.founder_id === me?.id) && r.status === 'PENDING'
  ) || []

  return (
    <PremiumPageShell
      icon={<Users className="h-6 w-6" />}
      title="Team & Mentors"
      description="Find mentors, investors, and grow your team."
      accent="brand"
    >
      <div className="space-y-8">

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Mentors */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-brand-500" /> Mentors
            </h2>
          </div>
          {mentors?.length ? (
            <div className="space-y-3">
              {mentors.map((m, i) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">{m.full_name || `Mentor #${m.id}`}</CardTitle>
                          <CardDescription>
                            {m.industry && `${m.industry} · `}{m.years_experience}y experience
                            {m.location && ` · ${m.location}`}
                          </CardDescription>
                        </div>
                        <Badge tone={m.is_available ? 'success' : 'neutral'}>
                          {m.is_available ? 'Available' : 'Busy'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {m.bio && <p className="text-sm text-fg-muted mb-2">{m.bio}</p>}
                      {m.expertise.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {m.expertise.slice(0, 6).map((e, j) => (
                            <Badge key={j} tone="brand">{e}</Badge>
                          ))}
                        </div>
                      )}
                      <Button size="sm" variant="outline" onClick={() => { setReqMentorId(m.id); setShowReqForm(true) }}>
                        <Send className="h-3 w-3" /> Request intro
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-8 text-fg-muted">
                <p className="text-sm">No mentors signed up yet.</p>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Investors */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-brand-500" /> Investors
            </h2>
          </div>
          {investors?.length ? (
            <div className="space-y-3">
              {investors.map((inv, i) => (
                <motion.div key={inv.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">{inv.full_name || `Investor #${inv.id}`}</CardTitle>
                          <CardDescription>
                            {inv.firm_name && `${inv.firm_name} · `}
                            {inv.location && `${inv.location}`}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="text-xs grid grid-cols-2 gap-2 mb-3">
                        <div>
                          <div className="text-fg-muted">Range</div>
                          <div className="font-medium">${inv.investment_range_min.toLocaleString()} – ${inv.investment_range_max.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-fg-muted">Stages</div>
                          <div className="font-medium">{inv.preferred_stages.join(', ') || 'Any'}</div>
                        </div>
                      </div>
                      {inv.preferred_industries.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {inv.preferred_industries.slice(0, 5).map((e, j) => (
                            <Badge key={j} tone="brand">{e}</Badge>
                          ))}
                        </div>
                      )}
                      <Button size="sm" variant="outline" onClick={() => { setConnReceiverId(inv.id); setShowConnForm(true) }}>
                        <Mail className="h-3 w-3" /> Connect
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-8 text-fg-muted">
                <p className="text-sm">No investors signed up yet.</p>
              </CardContent>
            </Card>
          )}
        </section>
      </div>

      {/* Mentor request form */}
      {showReqForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Request a mentor intro</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitRequest} className="space-y-3">
              <input
                value={reqTopic}
                onChange={e => setReqTopic(e.target.value)}
                placeholder="Topic (e.g. Pricing for SaaS)"
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                value={reqMessage}
                onChange={e => setReqMessage(e.target.value)}
                placeholder="Brief intro message (optional)"
                rows={3}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowReqForm(false)}>Cancel</Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Send
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showConnForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connect</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={sendConnection} className="space-y-3">
              <textarea
                value={connMessage}
                onChange={e => setConnMessage(e.target.value)}
                placeholder="Brief intro message"
                rows={3}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowConnForm(false)}>Cancel</Button>
                <Button type="submit"><Send className="h-4 w-4" /> Send</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Mentor requests + Connections */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Mentor Requests</h2>
          {!pendingMentorReqs.length ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-sm text-fg-muted text-center">No pending requests.</CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {pendingMentorReqs.map(r => (
                <Card key={r.id}>
                  <CardContent className="pt-4">
                    <div className="text-sm font-medium">{r.topic || 'Mentorship request'}</div>
                    {r.message && <p className="text-xs text-fg-muted mt-1">{r.message}</p>}
                    {me?.role === 'MENTOR' ? (
                      <div className="flex justify-end gap-2 mt-3">
                        <Button size="sm" variant="outline" onClick={() => updateMentorReq(r.id, 'DECLINED')}>
                          <X className="h-3 w-3" /> Decline
                        </Button>
                        <Button size="sm" onClick={() => updateMentorReq(r.id, 'ACCEPTED')}>
                          <CheckCircle2 className="h-3 w-3" /> Accept
                        </Button>
                      </div>
                    ) : (
                      <Badge tone="brand" className="mt-2">PENDING</Badge>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Connections</h2>
          {(pendingInboundConns.length + outboundConns.length) === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-sm text-fg-muted text-center">No connections yet.</CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {pendingInboundConns.map(c => (
                <Card key={c.id}>
                  <CardContent className="pt-4 flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm">New connection request</div>
                      {c.message && <p className="text-xs text-fg-muted mt-1">{c.message}</p>}
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => updateConnection(c.id, 'REJECTED')}>
                        <X className="h-3 w-3" />
                      </Button>
                      <Button size="sm" onClick={() => updateConnection(c.id, 'ACCEPTED')}>
                        <CheckCircle2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {outboundConns.map(c => (
                <Card key={c.id}>
                  <CardContent className="pt-4 flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm">Connection #{c.receiver_id}</div>
                      {c.message && <p className="text-xs text-fg-muted mt-1">{c.message}</p>}
                    </div>
                    <Badge tone={c.status === 'ACCEPTED' ? 'success' : c.status === 'REJECTED' ? 'danger' : 'brand'}>
                      {c.status}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Startup team members */}
      {startupId && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-500" /> Startup Team
            </h2>
            <Button variant="outline" onClick={() => setShowMemberForm(!showMemberForm)}>
              <Plus className="h-4 w-4" /> Add Member
            </Button>
          </div>

          {showMemberForm && (
            <Card>
              <CardContent className="pt-4">
                <form onSubmit={addMember} className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input
                      required
                      type="email"
                      value={memberEmail}
                      onChange={e => setMemberEmail(e.target.value)}
                      placeholder="User email (must be registered)"
                      className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      value={memberRole}
                      onChange={e => setMemberRole(e.target.value)}
                      placeholder="Role"
                      className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                    />
                    <select
                      value={memberCo}
                      onChange={e => setMemberCo(Number(e.target.value))}
                      className="bg-bg border border-border rounded-lg px-3 py-2 text-sm"
                    >
                      <option value={0}>Member</option>
                      <option value={1}>Co-founder</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowMemberForm(false)}>Cancel</Button>
                    <Button type="submit">Add</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {!members?.length ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-sm text-fg-muted text-center">
                Just you. Add co-founders and team members as they join.
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {members.map(m => (
                <Card key={m.id}>
                  <CardContent className="pt-4 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-sm">{m.user.full_name || m.user.email}</div>
                      <div className="text-xs text-fg-muted">{m.role || 'Member'}</div>
                      <div className="mt-2 flex gap-1">
                        {m.is_cofounder ? <Badge tone="brand">Co-founder</Badge> : <Badge tone="neutral">Member</Badge>}
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => removeMember(m.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}
      </div>
    </PremiumPageShell>
  )
}
