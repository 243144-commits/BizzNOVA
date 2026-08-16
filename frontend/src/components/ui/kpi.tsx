import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

type Props = {
  label: string
  value: string | number
  hint?: string
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'brand'
  icon?: React.ReactNode
  className?: string
}

const toneClass: Record<NonNullable<Props['tone']>, string> = {
  neutral: 'text-fg',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  brand: 'text-brand-600 dark:text-brand-300',
}

export function KPI({ label, value, hint, tone = 'neutral', icon, className }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={cn(
        'rounded-2xl border border-border bg-bg-subtle/60 p-5 shadow-card',
        className,
      )}
    >
      <div className="flex items-center justify-between text-sm text-fg-muted">
        <span>{label}</span>
        {icon}
      </div>
      <div className={cn('mt-2 text-3xl font-semibold tracking-tight', toneClass[tone])}>
        {value}
      </div>
      {hint ? <div className="mt-1 text-xs text-fg-subtle">{hint}</div> : null}
    </motion.div>
  )
}
