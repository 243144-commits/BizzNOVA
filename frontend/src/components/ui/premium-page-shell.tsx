import { cn } from '@/lib/utils'
import { ScrollReveal } from './scroll-reveal'

type Props = {
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  accent?: 'brand' | 'emerald' | 'fuchsia' | 'cyan' | 'amber'
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
}

const ACCENT: Record<NonNullable<Props['accent']>, string> = {
  brand: 'from-brand-500 to-violet-500',
  emerald: 'from-emerald-500 to-teal-500',
  fuchsia: 'from-fuchsia-500 to-pink-500',
  cyan: 'from-cyan-500 to-sky-500',
  amber: 'from-amber-500 to-orange-500',
}

/**
 * PremiumPageShell — wraps existing pages with a consistent hero strip,
 * subtle aurora, and animated entry. The body remains whatever the page
 * already renders; this layer only adds visual hierarchy.
 */
export function PremiumPageShell({
  title,
  description,
  icon,
  accent = 'brand',
  actions,
  children,
  className,
}: Props) {
  return (
    <div className={cn('space-y-8', className)}>
      <ScrollReveal>
        <header className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-bg-subtle to-bg p-6 md:p-8">
          <div className="aurora" />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {icon && (
                <div
                  className={cn(
                    'grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br text-white shadow-glow',
                    ACCENT[accent],
                  )}
                >
                  {icon}
                </div>
              )}
              <div>
                <h1 className="text-display-3 text-fg">{title}</h1>
                {description && (
                  <p className="mt-2 max-w-2xl text-fg-muted text-base leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        </header>
      </ScrollReveal>

      <ScrollReveal delay={0.05}>{children}</ScrollReveal>
    </div>
  )
}
