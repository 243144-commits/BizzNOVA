import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { CheckCircle2, AlertTriangle, Inbox } from 'lucide-react'

/* ------------------------------- EmptyState ------------------------------ */

type EmptyProps = {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: EmptyProps) {
  return (
    <div
      className={cn(
        'grid place-items-center rounded-2xl border border-dashed border-border bg-bg-subtle/40 p-10 text-center',
        className,
      )}
    >
      <div>
        <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          {icon ?? <Inbox className="h-6 w-6" />}
        </div>
        <div className="text-base font-semibold text-fg">{title}</div>
        {description && (
          <p className="mt-1 max-w-sm text-sm text-fg-muted">{description}</p>
        )}
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  )
}

/* ------------------------------- LoadingState ----------------------------- */

export function LoadingState({
  className,
  rows = 3,
  label = 'Loading…',
}: {
  className?: string
  rows?: number
  label?: string
}) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="bn-shimmer h-12 w-full rounded-xl border border-border"
        />
      ))}
      <div className="text-xs text-fg-muted">{label}</div>
    </div>
  )
}

/* ------------------------------- ErrorState ------------------------------- */

export function ErrorState({
  title = 'Something went wrong.',
  description = 'Your data couldn’t be loaded. Please try again.',
  action,
  className,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'grid place-items-center rounded-2xl border border-border bg-bg-subtle/40 p-10 text-center',
        className,
      )}
    >
      <div>
        <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-danger/10 text-danger">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="text-base font-semibold">{title}</div>
        <p className="mt-1 max-w-sm text-sm text-fg-muted">{description}</p>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  )
}

/* ------------------------------- SuccessState ----------------------------- */

export function SuccessState({
  title = 'Done.',
  description,
  className,
}: {
  title?: string
  description?: string
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
      className={cn(
        'flex items-center gap-3 rounded-xl border border-success/20 bg-success/10 p-3 text-sm',
        className,
      )}
    >
      <CheckCircle2 className="h-5 w-5 text-success" />
      <div>
        <div className="font-medium">{title}</div>
        {description && <div className="text-xs text-fg-muted">{description}</div>}
      </div>
    </motion.div>
  )
}
