import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

type OrbState = 'idle' | 'thinking' | 'analyzing' | 'success' | 'error'

type Props = {
  state?: OrbState
  size?: number
  className?: string
  /** Track cursor for subtle tilt */
  interactive?: boolean
  /** Show label below the orb */
  label?: string
}

/**
 * BizzNovaAIOrb — premium CSS-3D glowing orb with orbital rings, data nodes,
 * and parallax tilt. Lazy-friendly because it is GPU-only.
 */
export function AIOrb({
  state = 'idle',
  size = 360,
  className,
  interactive = true,
  label,
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (!interactive || !ref.current) return
    const el = ref.current
    let raf = 0
    let targetX = 0
    let targetY = 0
    let curX = 0
    let curY = 0

    function onMove(e: MouseEvent) {
      const rect = el!.getBoundingClientRect()
      const nx = (e.clientX - rect.left) / rect.width - 0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5
      targetX = nx * 6 // ±3deg
      targetY = -ny * 6
    }
    function tick() {
      curX += (targetX - curX) * 0.08
      curY += (targetY - curY) * 0.08
      setTilt({ x: curX, y: curY })
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('mousemove', onMove)
    raf = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [interactive])

  const stateColor: Record<OrbState, string> = {
    idle: 'from-brand-400 via-brand-500 to-violet-500',
    thinking: 'from-sky-400 via-brand-500 to-violet-500',
    analyzing: 'from-fuchsia-400 via-brand-500 to-cyan-400',
    success: 'from-emerald-400 via-brand-500 to-teal-400',
    error: 'from-rose-400 via-brand-500 to-orange-400',
  }

  const ringSpeed: Record<OrbState, string> = {
    idle: 'bn-spin-slow',
    thinking: 'bn-spin-slow [animation-duration:14s]',
    analyzing: 'bn-spin-slow [animation-duration:9s]',
    success: 'bn-spin-slow [animation-duration:18s]',
    error: 'bn-spin-slow [animation-duration:30s]',
  }

  return (
    <div
      className={cn(
        'relative grid place-items-center select-none bn-perspective',
        className,
      )}
      style={{ width: size, height: size }}
      ref={ref}
      aria-hidden
    >
      <div
        className="relative w-full h-full transition-transform duration-200 ease-standard will-change-transform"
        style={{
          transform: `rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
        }}
      >
        {/* Outermost halo */}
        <div
          className={cn(
            'absolute inset-0 rounded-full blur-3xl opacity-60 bn-pulse-glow bg-gradient-to-br',
            stateColor[state],
          )}
        />

        {/* Orb body */}
        <div
          className={cn(
            'absolute inset-[18%] rounded-full bg-gradient-to-br shadow-glow',
            stateColor[state],
          )}
        >
          {/* Inner sheen */}
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.65),transparent_45%)]" />
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_75%_80%,rgba(0,0,0,0.35),transparent_55%)]" />
        </div>

        {/* Orbital ring 1 */}
        <div
          className={cn(
            'absolute inset-[6%] rounded-full border border-brand-400/40 [transform:rotateX(72deg)]',
            ringSpeed[state],
          )}
        >
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-brand-400 shadow-[0_0_18px_4px_rgb(99_102_241/0.55)]" />
          <span className="absolute top-1/2 -right-1 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-violet-400 shadow-[0_0_14px_3px_rgb(168_85_247/0.55)]" />
        </div>

        {/* Orbital ring 2 */}
        <div
          className={cn(
            'absolute inset-[2%] rounded-full border border-fuchsia-400/30 [transform:rotateX(58deg)_rotateY(20deg)]',
            ringSpeed[state] === 'bn-spin-slow' ? 'bn-spin-rev' : 'bn-spin-rev [animation-duration:20s]',
          )}
        >
          <span className="absolute top-2 left-1/3 h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_2px_rgb(34_211_238/0.55)]" />
          <span className="absolute bottom-3 right-1/4 h-1 w-1 rounded-full bg-brand-300 shadow-[0_0_8px_2px_rgb(165_180_252/0.55)]" />
          <span className="absolute top-1/2 left-1 h-1 w-1 rounded-full bg-fuchsia-300" />
        </div>

        {/* Orbital ring 3 */}
        <div
          className={cn(
            'absolute inset-[-2%] rounded-full border border-cyan-300/20 [transform:rotateY(60deg)]',
            'bn-spin-slow [animation-duration:32s]',
          )}
        >
          <span className="absolute top-1/2 right-2 h-1 w-1 rounded-full bg-cyan-300/90" />
        </div>

        {/* Data nodes around */}
        {state !== 'idle' && (
          <div className="absolute inset-0">
            {Array.from({ length: 6 }).map((_, i) => (
              <span
                key={i}
                className="absolute h-1.5 w-1.5 rounded-full bg-brand-300/80 shadow-[0_0_12px_2px_rgb(99_102_241/0.45)] bn-pulse-glow"
                style={{
                  top: `${20 + ((i * 47) % 60)}%`,
                  left: `${10 + ((i * 71) % 80)}%`,
                  animationDelay: `${i * 0.4}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {label && (
        <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.18em] text-fg-muted">
          {label}
        </div>
      )}
    </div>
  )
}
