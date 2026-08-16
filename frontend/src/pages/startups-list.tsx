import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Trash2, Rocket } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { StaggerContainer, StaggerItem } from '@/components/ui/stagger-container'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'
import { formatDate } from '@/lib/utils'

type Startup = {
  id: number; name: string; one_line_idea: string; stage: string
  industry?: string | null; created_at: string
}

export default function StartupsPage() {
  const navigate = useNavigate()
  const setActive = useActiveStartup((s) => s.setStartupId)
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['my-startups'],
    queryFn: async () => (await api.get<Startup[]>('/api/startups/')).data,
  })

  const del = useMutation({
    mutationFn: async (id: number) => api.delete(`/api/startups/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-startups'] })
      toast.success('Startup deleted')
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Delete failed'),
  })

  if (isLoading) return (
    <PremiumPageShell icon={<Rocket className="h-6 w-6" />} title="Your Startups" description="Manage and switch between startups." accent="brand">
      <div className="grid md:grid-cols-3 gap-4">{[1,2,3].map(i=><div key={i} className="bn-shimmer h-40 rounded-2xl border border-border" />)}</div>
    </PremiumPageShell>
  )

  return (
    <PremiumPageShell
      icon={<Rocket className="h-6 w-6" />}
      title="Your Startups"
      description="Manage and switch between startups."
      accent="brand"
      actions={
        <Button onClick={() => navigate('/startups/new')}>
          <Plus className="h-4 w-4" /> New startup
        </Button>
      }
    >
      <div className="space-y-6">
        {(!data || data.length === 0) ? (
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle>No startups yet</CardTitle>
              <CardDescription>Create your first startup to start tracking and analysing.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => navigate('/startups/new')}>Create your first startup</Button>
            </CardContent>
          </Card>
        ) : (
          <StaggerContainer className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.map((s) => (
              <StaggerItem key={s.id}>
                <Card className="hover:-translate-y-0.5 transition-transform h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="line-clamp-1">{s.name}</CardTitle>
                      <Badge tone="brand">{s.stage}</Badge>
                    </div>
                    <CardDescription className="line-clamp-2">{s.one_line_idea}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {s.industry && <div className="text-xs text-fg-muted">{s.industry}</div>}
                    <div className="text-xs text-fg-subtle">Created {formatDate(s.created_at)}</div>
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" onClick={() => { setActive(s.id); navigate('/') }}>Open</Button>
                      <Button size="sm" variant="outline" onClick={() => navigate(`/idea?startup=${s.id}`)}>Analyze</Button>
                      <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Delete ${s.name}?`)) del.mutate(s.id) }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </div>
    </PremiumPageShell>
  )
}
