import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useActiveStartup } from '@/store/active-startup'
import { cn } from '@/lib/utils'

type Startup = {
  id: number; name: string; one_line_idea: string; stage: string
}

export function StartupSwitcher() {
  const { startupId, setStartupId } = useActiveStartup()
  const [open, setOpen] = useState(false)

  const { data } = useQuery({
    queryKey: ['my-startups'],
    queryFn: async () => (await api.get<Startup[]>('/api/startups/')).data,
  })

  // Auto-pick first startup if none selected
  useEffect(() => {
    if (startupId == null && data && data.length > 0) {
      setStartupId(data[0].id)
    }
  }, [data, startupId, setStartupId])

  const current = data?.find((s) => s.id === startupId)

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-bg-subtle text-sm hover:bg-bg-muted"
      >
        <span className="text-fg-muted">Startup:</span>
        <span className="font-medium">{current?.name ?? 'Select…'}</span>
        <ChevronDown className="h-4 w-4 text-fg-muted" />
      </button>
      {open && (
        <div
          className="absolute right-0 mt-1 w-72 rounded-xl border border-border bg-bg shadow-card z-40"
          onMouseLeave={() => setOpen(false)}
        >
          {(!data || data.length === 0) && (
            <div className="p-3 text-sm text-fg-muted">No startups yet. Create one.</div>
          )}
          {data?.map((s) => (
            <button
              key={s.id}
              onClick={() => { setStartupId(s.id); setOpen(false) }}
              className={cn(
                'w-full text-left px-3 py-2 hover:bg-bg-muted text-sm border-b border-border last:border-b-0',
                s.id === startupId && 'bg-brand-50 dark:bg-brand-900/30',
              )}
            >
              <div className="font-medium">{s.name}</div>
              <div className="text-xs text-fg-muted line-clamp-1">{s.one_line_idea}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
