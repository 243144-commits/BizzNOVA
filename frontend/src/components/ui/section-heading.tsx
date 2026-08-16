import { cn } from '@/lib/utils'

type Props = {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  align?: 'left' | 'center'
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: Props) {
  return (
    <div
      className={cn(
        'max-w-3xl',
        align === 'center' && 'mx-auto text-center',
        className,
      )}
    >
      {eyebrow && (
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-subtle/60 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-fg-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
          {eyebrow}
        </div>
      )}
      <h2 className="mt-4 text-display-3 text-fg">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-fg-muted text-base md:text-lg leading-relaxed">
          {description}
        </p>
      )}
    </div>
  )
}
