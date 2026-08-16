import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Bell, CheckCircle2, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PremiumPageShell } from '@/components/ui/premium-page-shell'
import { api } from '@/lib/api'

type Notification = {
  id: number
  title: string
  body?: string | null
  type?: string | null
  is_read: number
  related_url?: string | null
  created_at: string
}

export default function NotificationsPage() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get<Notification[]>('/api/notifications')).data,
  })

  const markAllMut = useMutation({
    mutationFn: async () => (await api.post('/api/notifications/mark-all-read')).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      toast.success('All marked as read')
    },
  })

  const markMut = useMutation({
    mutationFn: async (id: number) => (await api.patch(`/api/notifications/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })

  if (isLoading) return <div className="text-fg-muted">Loading…</div>

  const unread = data?.filter(n => !n.is_read).length || 0

  return (
    <PremiumPageShell
      icon={<Bell className="h-6 w-6" />}
      title="Notifications"
      description={`${unread} unread notification${unread !== 1 ? 's' : ''}`}
      accent="brand"
      actions={
        unread > 0 ? (
          <Button variant="outline" onClick={() => markAllMut.mutate()}>
            <Check className="h-4 w-4" /> Mark all read
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-6">

      {!data?.length ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-fg-muted">
            <Bell className="h-12 w-12 mb-3 opacity-20" />
            <p>You're all caught up.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {data.map((n, i) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
            >
              <Card className={!n.is_read ? 'border-brand-500' : ''}>
                <CardContent className="pt-4 flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 grid place-items-center shrink-0">
                    {n.is_read ? <CheckCircle2 className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-sm">{n.title}</div>
                      <span className="text-xs text-fg-muted">{new Date(n.created_at).toLocaleString()}</span>
                    </div>
                    {n.body && <p className="text-xs text-fg-muted mt-1">{n.body}</p>}
                    {n.type && <Badge tone="neutral" className="mt-2">{n.type}</Badge>}
                  </div>
                  {!n.is_read && (
                    <Button size="sm" variant="ghost" onClick={() => markMut.mutate(n.id)}>
                      <Check className="h-3 w-3" />
                    </Button>
                  )}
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
