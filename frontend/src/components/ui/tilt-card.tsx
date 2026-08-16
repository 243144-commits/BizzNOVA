import { useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Props = {
  children: ReactNode
  className?: string
  /** Max tilt degrees */
  amount?: number
  /** Show moving highlight */
  glow?: boolean
}

/**
 * Subtle 3D tilt card — uses CSS perspective only (no Three.js).
 * Cursor-driven rotateX/rotateY with a moving radial highlight.
 */
export function TiltCard({ children, className, amount = 4, glow = true }: Props) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [t, setT] = useState({ rx: 0, ry: 0, mx: '50%', my: '50%' })

  function onMove(e: React.MouseEvent) {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    setT({
      rx: -y * amount,
      ry: x * amount,
      mx: `${(x + 0.5) * 100}%`,
      my: `${(y + 0.5) * 100}%`,
    })
  }
  function onLeave() {
    setT({ rx: 0, ry: 0, mx: '50%', my: '50%' })
  }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={cn('relative bn-perspective transition-transform duration-200 ease-standard will-change-transform', className)}
      style={{ transform: `rotateX(${t.rx}deg) rotateY(${t.ry}deg)` }}
    >
      {children}
      {glow && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(280px 200px at ${t.mx} ${t.my}, rgb(var(--brand-500) / 0.18), transparent 60%)`,
            opacity: 1,
          }}
        />
      )}
    </div>
  )
}
