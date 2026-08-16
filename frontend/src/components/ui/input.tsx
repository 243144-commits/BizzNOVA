import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...p }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full h-9 px-3 rounded-lg border border-border bg-bg text-fg outline-none focus:ring-2 focus:ring-ring placeholder:text-fg-subtle',
        className,
      )}
      {...p}
    />
  ),
)
Input.displayName = 'Input'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...p }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full min-h-24 px-3 py-2 rounded-lg border border-border bg-bg text-fg outline-none focus:ring-2 focus:ring-ring placeholder:text-fg-subtle',
        className,
      )}
      {...p}
    />
  ),
)
Textarea.displayName = 'Textarea'

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...p }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full h-9 px-3 rounded-lg border border-border bg-bg text-fg outline-none focus:ring-2 focus:ring-ring',
        className,
      )}
      {...p}
    />
  ),
)
Select.displayName = 'Select'

export function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm text-fg-muted">{children}</span>
      {hint ? <span className="block text-xs text-fg-subtle mt-0.5">{hint}</span> : null}
    </label>
  )
}

export function Field({
  label,
  hint,
  children,
  required,
}: {
  label: string
  hint?: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1">
      <Label hint={hint}>
        {label} {required ? <span className="text-danger">*</span> : null}
      </Label>
      {children}
    </div>
  )
}
