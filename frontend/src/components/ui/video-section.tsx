import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { cn } from '@/lib/utils'

type Props = {
  src?: string
  poster?: string
  className?: string
}

/**
 * Cinematic scroll-driven video section.
 * - Lazy-loads via dynamic import-friendly markup.
 * - Falls back gracefully if the asset is missing.
 * - Honors prefers-reduced-motion (skips scrubbing, still reveals text).
 */
export function VideoSection({ src = '/videos/bizznova-background.mp4', poster, className }: Props) {
  const ref = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  const [available, setAvailable] = useState<boolean>(true)
  const [playing, setPlaying] = useState(false)

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })

  const scale = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [1.08, 1])
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.85, 1], [0, 1, 1, 0.4])
  const titleY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [40, -20])

  // Probe the video so we can show the fallback when missing.
  useEffect(() => {
    if (!src) {
      setAvailable(false)
      return
    }
    const test = document.createElement('video')
    test.preload = 'metadata'
    test.src = src
    const ok = () => setAvailable(true)
    const bad = () => setAvailable(false)
    test.addEventListener('loadeddata', ok, { once: true })
    test.addEventListener('error', bad, { once: true })
    return () => {
      test.removeEventListener('loadeddata', ok)
      test.removeEventListener('error', bad)
    }
  }, [src])

  return (
    <section
      ref={ref}
      className={cn(
        'relative w-full overflow-hidden',
        'h-[80vh] md:h-[90vh]',
        className,
      )}
    >
      {/* Video or animated gradient fallback */}
      <motion.div className="absolute inset-0" style={{ scale, opacity }}>
        {available ? (
          <video
            className="h-full w-full object-cover"
            src={src}
            poster={poster}
            autoPlay={!reduced}
            muted
            loop
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
          />
        ) : (
          <VideoFallback />
        )}
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-bg/70 via-bg/55 to-bg/85" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgb(0_0_0/0.45)_100%)]" />
      </motion.div>

      {/* Text */}
      <motion.div
        className="relative z-10 grid h-full place-items-center px-6 text-center"
        style={{ y: titleY }}
      >
        <div>
          <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white/70 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
            BizzNova Intelligence
          </div>
          <h3 className="mx-auto max-w-3xl text-display-2 text-white">
            One intelligence layer.
            <br />
            <span className="text-gradient">For your entire startup.</span>
          </h3>
          <p className="mx-auto mt-4 max-w-xl text-white/70">
            From the first spark of an idea to a fundable company — the same
            operating system, the same intelligence.
          </p>
        </div>
      </motion.div>

      {/* Soft edges */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-bg to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg to-transparent" />
    </section>
  )
}

function VideoFallback() {
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0 aurora" />
      <div className="absolute inset-0 grid-bg opacity-50" />
      <div className="absolute inset-0">
        {Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            className="absolute h-px w-px rounded-full bg-brand-300/80 shadow-[0_0_6px_2px_rgb(99_102_241/0.45)]"
            style={{
              top: `${(i * 37) % 100}%`,
              left: `${(i * 53) % 100}%`,
              opacity: 0.7,
            }}
          />
        ))}
      </div>
    </div>
  )
}
