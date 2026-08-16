import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ShieldCheck, Users, Building2, BarChart3, ToggleLeft, ToggleRight, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'
import { useAuth } from '@/store/auth'

type Stats = {
  total_users: number
  total_startups: number
  total_competitions: number
  total_ai_analyses: number
  by_role: Record<string, number>
}

type AdminUser = {
  id: number
  email: string
  full_name?: string | null
  role: string
  is_active: boolean
  is_verified: boolean
  created_at: string
}

export default function AdminPage() {
  const { user } = useAuth()
  const qc = useQueryClient()

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    enabled: user?.role === 'ADMIN',
    queryFn: async () => (await api.get<Stats>('/api/admin/stats')).data,
  })

  const { data: users } = useQuery({
    queryKey: ['admin-users'],
    enabled: user?.role === 'ADMIN',
    queryFn: async () => (await api.get<AdminUser[]>('/api/admin/users')).data,
  })

  const toggleMut = useMutation({
    mutationFn: async (id: number) => (await api.patch(`/api/admin/users/${id}/toggle-active`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  if (user?.role !== 'ADMIN') {
    return (
      <PremiumPageShell icon={<ShieldCheck className="h-6 w-6" />} title="Admin" description="Platform health and user management." accent="fuchsia">
        <Card>
          <CardHeader>
            <CardTitle>Admin only</CardTitle>
            <CardDescription>This dashboard is restricted to admin users.</CardDescription>
          </CardHeader>
        </Card>
      </PremiumPageShell>
    )
  }

  return (
    <PremiumPageShell
      icon={<ShieldCheck className="h-6 w-6" />}
      title="Admin"
      description="Platform health and user management."
      accent="fuchsia"
    >
      <div className="space-y-8">

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Users" value={stats?.total_users ?? '—'} icon={<Users className="h-4 w-4" />} />
        <KpiCard label="Startups" value={stats?.total_startups ?? '—'} icon={<Building2 className="h-4 w-4" />} />
        <KpiCard label="Competitions" value={stats?.total_competitions ?? '—'} icon={<Sparkles className="h-4 w-4" />} />
        <KpiCard label="AI Analyses" value={stats?.total_ai_analyses ?? '—'} icon={<BarChart3 className="h-4 w-4" />} />
      </section>

      {/* Role breakdown */}
      {stats?.by_role && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Role breakdown</h2>
          <Card>
            <CardContent className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(stats.by_role).map(([role, count]) => (
                <div key={role} className="bg-bg-muted rounded p-3">
                  <div className="text-xs text-fg-muted">{role}</div>
                  <div className="text-2xl font-semibold">{count}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}

      {/* Users */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Users</h2>
        {!users?.length ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-fg-muted text-sm">No users.</CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {users.map((u, i) => (
              <motion.div
                key={u.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
              >
                <Card>
                  <CardContent className="pt-4 flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-bg-muted grid place-items-center shrink-0 text-xs font-semibold">
                      {(u.full_name || u.email).slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">{u.full_name || u.email}</div>
                      <div className="text-xs text-fg-muted">{u.email}</div>
                    </div>
                    <Badge tone="brand">{u.role}</Badge>
                    {u.is_verified && <Badge tone="success">Verified</Badge>}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleMut.mutate(u.id)}
                    >
                      {u.is_active ? <ToggleRight className="h-4 w-4 text-emerald-500" /> : <ToggleLeft className="h-4 w-4 text-fg-muted" />}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </section>
      </div>
    </PremiumPageShell>
  )
}

function KpiCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription className="flex items-center gap-1">
          {icon}
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  )
}
