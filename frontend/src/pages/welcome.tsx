import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import {
  Sparkles, Lightbulb, Target, Users, Briefcase, FileText, BarChart3,
  Rocket, Trophy, Network, ArrowRight, ShieldCheck, Compass, Wand2,
  CheckCircle2, Star, Search, Bell, Menu, X,
} from 'lucide-react'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'
import { AIOrb } from '@/components/ui/ai-orb'
import { VideoSection } from '@/components/ui/video-section'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { StaggerContainer, StaggerItem } from '@/components/ui/stagger-container'
import { SectionHeading } from '@/components/ui/section-heading'
import { TiltCard } from '@/components/ui/tilt-card'
import { useAuth } from '@/store/auth'
import { cn } from '@/lib/utils'

const NAV = [
  { label: 'Product', href: '#product' },
  { label: 'How It Works', href: '#journey' },
  { label: 'Intelligence', href: '#intelligence' },
  { label: 'Network', href: '#network' },
  { label: 'About', href: '#about' },
]

export default function WelcomePage() {
  const { user } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Cursor-driven hero parallax
  const { scrollYProgress } = useScroll()
  const heroY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -60])

  return (
    <div className="min-h-screen bg-bg text-fg overflow-x-hidden">
      <Navbar scrolled={scrolled} signedIn={!!user} />
      <Hero y={heroY} />
      <VideoSection />
      <Journey />
      <BentoIntelligence />
      <ProductPreview />
      <Ecosystem />
      <FinalCta />
      <Footer />
    </div>
  )
}

/* ----------------------------- Navbar ---------------------------- */

function Navbar({ scrolled, signedIn }: { scrolled: boolean; signedIn: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header
      className={cn(
        'fixed top-0 inset-x-0 z-50 transition-all duration-300',
        scrolled
          ? 'border-b border-border bg-bg/80 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70'
          : 'border-b border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto max-w-7xl px-4 md:px-6 h-14 flex items-center gap-6">
        {/* Logo */}
        <Link to="/welcome" className="flex items-center gap-2 shrink-0">
          <div className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-glow">
            <span className="font-bold">B</span>
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgb(16_185_129/0.6)]" />
          </div>
          <span className="font-semibold">BizzNova</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 ml-4">
          {NAV.map((n) => (
            <a
              key={n.label}
              href={n.href}
              className="px-3 py-1.5 text-sm text-fg-muted hover:text-fg rounded-md hover:bg-bg-muted/60 transition-colors"
            >
              {n.label}
            </a>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="ml-auto hidden md:flex items-center gap-2">
          {signedIn ? (
            <Link to="/" className="text-sm text-fg-muted hover:text-fg px-3 py-1.5 transition-colors">
              Open dashboard
            </Link>
          ) : (
            <Link to="/login" className="text-sm text-fg-muted hover:text-fg px-3 py-1.5 transition-colors">
              Log in
            </Link>
          )}
          <Link to={signedIn ? '/' : '/register'}>
            <InteractiveHoverButton
              text="Start Building"
              className={cn(
                'border text-white',
                scrolled ? 'border-brand-500 bg-brand-500' : 'border-brand-400 bg-brand-500',
              )}
            />
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          className="ml-auto md:hidden p-2 rounded-lg border border-border bg-bg-subtle/60 text-fg-muted hover:text-fg transition-colors"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            className="overflow-hidden border-b border-border bg-bg/95 backdrop-blur-xl md:hidden"
          >
            <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col gap-1">
              {NAV.map((n) => (
                <a
                  key={n.label}
                  href={n.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 text-sm text-fg-muted hover:text-fg rounded-lg hover:bg-bg-muted/60 transition-colors"
                >
                  {n.label}
                </a>
              ))}
              <div className="mt-3 pt-3 border-t border-border flex flex-col gap-2">
                {signedIn ? (
                  <Link to="/" onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 text-sm text-fg-muted hover:text-fg rounded-lg hover:bg-bg-muted/60 transition-colors">
                    Open dashboard
                  </Link>
                ) : (
                  <Link to="/login" onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 text-sm text-fg-muted hover:text-fg rounded-lg hover:bg-bg-muted/60 transition-colors">
                    Log in
                  </Link>
                )}
                <Link to={signedIn ? '/' : '/register'} onClick={() => setMobileOpen(false)}
                  className="mx-3 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white text-center hover:bg-brand-600 transition-colors">
                  Start Building
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

/* ----------------------------- Hero ---------------------------- */

function Hero({ y }: { y: any }) {
  return (
    <section className="relative pt-32 pb-24 md:pt-40 md:pb-32">
      <div className="aurora" />
      <div className="grid-bg absolute inset-0 opacity-50 pointer-events-none" />

      <motion.div
        style={{ y }}
        className="relative mx-auto max-w-7xl px-4 md:px-6 grid lg:grid-cols-[1.05fr_0.95fr] gap-10 items-center"
      >
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-subtle/60 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-fg-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            The AI Operating System for Startups
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
            className="mt-6 text-display-1"
          >
            Build smarter.
            <br />
            <span className="text-gradient">Grow faster.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.32, 0.72, 0, 1] }}
            className="mt-5 max-w-xl text-lg text-fg-muted"
          >
            Your AI operating system for turning startup ideas into validated
            products, measurable growth, funding readiness, and meaningful
            connections.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.32, 0.72, 0, 1] }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link to="/register">
              <InteractiveHoverButton
                text="Start Building"
                className="border border-brand-500 bg-brand-500 text-white"
              />
            </Link>
            <a href="#intelligence">
              <button
                className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-subtle/60 px-5 py-2.5 text-sm font-medium text-fg hover:border-brand-400 transition-colors"
              >
                Explore BizzNova
                <ArrowRight className="h-4 w-4" />
              </button>
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-fg-muted"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-500" />
              No credit card required
            </span>
            <span className="inline-flex items-center gap-2">
              <Star className="h-4 w-4 text-brand-500" />
              Built for founders, mentors & investors
            </span>
          </motion.div>
        </div>

        <div className="relative grid place-items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.32, 0.72, 0, 1] }}
          >
            <AIOrb size={460} label="BizzNova Intelligence" />
          </motion.div>
        </div>
      </motion.div>

      {/* Trust strip */}
      <div className="relative mx-auto mt-16 max-w-7xl px-4 md:px-6">
        <div className="text-center text-xs uppercase tracking-[0.22em] text-fg-subtle">
          Designed for the journey from idea → scale
        </div>
        <div className="mt-6 grid grid-cols-2 md:grid-cols-6 gap-3 opacity-80">
          {['Validate', 'Build', 'Measure', 'Grow', 'Fund', 'Scale'].map((s, i) => (
            <motion.div
              key={s}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i, duration: 0.45 }}
              className="rounded-xl border border-border bg-bg-subtle/40 py-3 text-center text-sm font-medium"
            >
              {s}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------- Journey ---------------------------- */

const STAGES = [
  { key: 'IDEA',       label: 'Idea',       icon: Lightbulb, desc: 'Capture the spark.' },
  { key: 'UNDERSTAND', label: 'Understand', icon: Compass,  desc: 'Map the problem.' },
  { key: 'VALIDATE',   label: 'Validate',   icon: Target,   desc: 'Test with real users.' },
  { key: 'BUILD',      label: 'Build',      icon: Rocket,   desc: 'Ship the MVP.' },
  { key: 'MEASURE',    label: 'Measure',    icon: BarChart3, desc: 'Track what matters.' },
  { key: 'GROW',       label: 'Grow',       icon: TrendingUpIcon, desc: 'Compounding traction.' },
  { key: 'FUND',       label: 'Fund',       icon: Wand2,    desc: 'Get investor-ready.' },
  { key: 'CONNECT',    label: 'Connect',    icon: Network,  desc: 'Find mentors & talent.' },
  { key: 'SCALE',      label: 'Scale',      icon: Trophy,   desc: 'Beyond product-market fit.' },
]

function TrendingUpIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17l6-6 4 4 8-8" /><path d="M14 7h7v7" />
    </svg>
  )
}

function Journey() {
  return (
    <section id="journey" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <ScrollReveal>
          <SectionHeading
            align="center"
            eyebrow="The startup journey"
            title={<>From idea to <span className="text-gradient">scale</span> — one operating system.</>}
            description="Every founder runs the same nine-stage journey. BizzNova gives each stage its own intelligence, surface, and momentum."
          />
        </ScrollReveal>

        <div className="relative mt-14">
          <div className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
          <StaggerContainer className="grid grid-cols-3 md:grid-cols-9 gap-4">
            {STAGES.map((s) => {
              const Icon = s.icon
              return (
                <StaggerItem
                  key={s.key}
                  className="relative grid place-items-center"
                >
                  <div className="group relative z-10 grid h-14 w-14 place-items-center rounded-full border border-border bg-bg shadow-card transition-all hover:-translate-y-1 hover:border-brand-400 hover:shadow-glow">
                    <Icon className="h-5 w-5 text-fg-muted group-hover:text-brand-500 transition-colors" />
                  </div>
                  <div className="mt-3 text-center">
                    <div className="text-xs font-semibold uppercase tracking-wider">{s.label}</div>
                    <div className="mt-1 text-[11px] text-fg-muted max-w-[8rem]">{s.desc}</div>
                  </div>
                </StaggerItem>
              )
            })}
          </StaggerContainer>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------- Bento ---------------------------- */

const BENTO = [
  {
    title: 'Idea Intelligence',
    desc: 'Score 7 dimensions of your idea: problem, market, differentiation, monetization, scalability.',
    icon: Lightbulb,
    accent: 'from-brand-500 to-violet-500',
    size: 'lg:col-span-2 lg:row-span-2',
    visual: 'orb',
  },
  {
    title: 'Market Intelligence',
    desc: 'AI market analysis & customer personas grounded in your data.',
    icon: Target,
    accent: 'from-cyan-500 to-brand-500',
    size: 'lg:col-span-2',
    visual: 'chart',
  },
  {
    title: 'Competitor Matrix',
    desc: 'Compare head-to-head and find your gap.',
    icon: Users,
    accent: 'from-fuchsia-500 to-brand-500',
    size: 'lg:col-span-2',
    visual: 'matrix',
  },
  {
    title: 'MVP Builder',
    desc: 'Backlog, priority, effort.',
    icon: Briefcase,
    accent: 'from-emerald-500 to-brand-500',
    size: 'lg:col-span-1',
    visual: 'kanban',
  },
  {
    title: 'Growth Analytics',
    desc: 'Users, revenue, retention.',
    icon: BarChart3,
    accent: 'from-amber-500 to-brand-500',
    size: 'lg:col-span-1',
    visual: 'line',
  },
  {
    title: 'Funding Intelligence',
    desc: 'Readiness score, allocation, 1-page investor summary.',
    icon: ShieldCheck,
    accent: 'from-violet-500 to-brand-500',
    size: 'lg:col-span-2',
    visual: 'donut',
  },
  {
    title: 'Team Matching',
    desc: 'Find co-founders who complement you.',
    icon: Users,
    accent: 'from-rose-500 to-brand-500',
    size: 'lg:col-span-1',
    visual: 'avatars',
  },
  {
    title: 'Mentor Network',
    desc: 'Operators who have done it before.',
    icon: Sparkles,
    accent: 'from-brand-500 to-fuchsia-500',
    size: 'lg:col-span-1',
    visual: 'cards',
  },
]

function BentoIntelligence() {
  return (
    <section id="intelligence" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <ScrollReveal>
          <SectionHeading
            align="center"
            eyebrow="AI Intelligence"
            title={<>A premium <span className="text-gradient">intelligence layer</span> behind every move.</>}
            description="Each capability is a real BizzNova module — not a marketing promise."
          />
        </ScrollReveal>

        <StaggerContainer className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 auto-rows-[12rem] gap-4">
          {BENTO.map((b) => {
            const Icon = b.icon
            return (
              <StaggerItem key={b.title} className={cn('group', b.size)}>
                <TiltCard className="h-full">
                  <div className="relative h-full overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-bg-subtle to-bg p-5 transition-all group-hover:border-brand-400">
                    <div className={cn('absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-30 blur-3xl bg-gradient-to-br', b.accent)} />
                    <div className="relative z-10 flex h-full flex-col">
                      <div className={cn('inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-glow', b.accent)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="mt-3 text-base font-semibold">{b.title}</div>
                      <div className="mt-1 text-sm text-fg-muted">{b.desc}</div>
                      <div className="mt-auto pt-4">
                        <BentoVisual kind={b.visual} />
                      </div>
                    </div>
                  </div>
                </TiltCard>
              </StaggerItem>
            )
          })}
        </StaggerContainer>
      </div>
    </section>
  )
}

function BentoVisual({ kind }: { kind: string }) {
  if (kind === 'orb') {
    return (
      <div className="flex justify-center pt-4">
        <AIOrb size={170} interactive={false} />
      </div>
    )
  }
  if (kind === 'chart') {
    return (
      <div className="flex items-end gap-1 h-16">
        {[40, 60, 35, 75, 55, 85, 65, 95].map((h, i) => (
          <motion.span
            key={i}
            initial={{ height: 0 }}
            whileInView={{ height: `${h}%` }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05, duration: 0.6 }}
            className="w-2 rounded-sm bg-gradient-to-t from-brand-500 to-cyan-400"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    )
  }
  if (kind === 'matrix') {
    return (
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 9 }).map((_, i) => (
          <span
            key={i}
            className={cn(
              'h-6 rounded',
              i === 4 ? 'bg-brand-500 shadow-glow'
              : i % 3 === 0 ? 'bg-emerald-500/70'
              : i % 2 === 0 ? 'bg-fuchsia-500/50'
              : 'bg-bg-muted',
            )}
          />
        ))}
      </div>
    )
  }
  if (kind === 'kanban') {
    return (
      <div className="grid grid-cols-3 gap-1.5">
        {['bg-brand-500/80', 'bg-warning/70', 'bg-success/70'].map((c, i) => (
          <div key={i} className="space-y-1.5">
            <div className={cn('h-2 rounded', c)} />
            <div className="h-3 rounded bg-bg-muted" />
            <div className="h-3 rounded bg-bg-muted" />
          </div>
        ))}
      </div>
    )
  }
  if (kind === 'line') {
    return (
      <svg viewBox="0 0 200 60" className="w-full h-16">
        <defs>
          <linearGradient id="bentoLine" x1="0" x2="1">
            <stop offset="0" stopColor="rgb(var(--brand-500))" />
            <stop offset="1" stopColor="rgb(245 158 11)" />
          </linearGradient>
        </defs>
        <motion.path
          d="M0 50 Q40 10 80 30 T160 18 T200 8"
          fill="none"
          stroke="url(#bentoLine)"
          strokeWidth="2.5"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.32, 0.72, 0, 1] }}
        />
      </svg>
    )
  }
  if (kind === 'donut') {
    return (
      <div className="flex items-center gap-3">
        <svg width="72" height="72" viewBox="0 0 72 72">
          <circle cx="36" cy="36" r="28" fill="none" stroke="rgb(var(--bg-muted))" strokeWidth="8" />
          <motion.circle
            cx="36" cy="36" r="28" fill="none"
            stroke="rgb(var(--brand-500))"
            strokeWidth="8"
            strokeDasharray={`${(0.7) * 2 * Math.PI * 28} ${2 * Math.PI * 28}`}
            strokeLinecap="round"
            transform="rotate(-90 36 36)"
            initial={{ strokeDasharray: `0 ${2 * Math.PI * 28}` }}
            whileInView={{ strokeDasharray: `${0.7 * 2 * Math.PI * 28} ${2 * Math.PI * 28}` }}
            viewport={{ once: true }}
            transition={{ duration: 1.2 }}
          />
        </svg>
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-2"><span className="h-2 w-2 rounded bg-brand-500" /> Product 40%</div>
          <div className="flex items-center gap-2"><span className="h-2 w-2 rounded bg-violet-500" /> Marketing 25%</div>
          <div className="flex items-center gap-2"><span className="h-2 w-2 rounded bg-cyan-500" /> Team 20%</div>
        </div>
      </div>
    )
  }
  if (kind === 'avatars') {
    return (
      <div className="flex -space-x-2">
        {['bg-brand-500', 'bg-emerald-500', 'bg-amber-500', 'bg-fuchsia-500'].map((c, i) => (
          <span
            key={i}
            className={cn('h-7 w-7 rounded-full ring-2 ring-bg grid place-items-center text-[10px] font-bold text-white', c)}
          >
            {String.fromCharCode(65 + i)}
          </span>
        ))}
        <span className="h-7 w-7 rounded-full ring-2 ring-bg grid place-items-center text-[10px] bg-bg-muted">
          +9
        </span>
      </div>
    )
  }
  // cards
  return (
    <div className="grid grid-cols-2 gap-2">
      {[
        'bg-brand-500/20 text-brand-300',
        'bg-emerald-500/20 text-emerald-300',
        'bg-fuchsia-500/20 text-fuchsia-300',
        'bg-cyan-500/20 text-cyan-300',
      ].map((c, i) => (
        <div key={i} className={cn('rounded-md p-1.5 text-[10px] font-medium', c)}>
          Mentor {i + 1}
        </div>
      ))}
    </div>
  )
}

/* ---------------------------- Product Preview ---------------------------- */

function ProductPreview() {
  return (
    <section id="product" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <ScrollReveal>
          <SectionHeading
            align="center"
            eyebrow="Product preview"
            title={<>The actual BizzNova <span className="text-gradient">workspace</span>.</>}
            description="No mockups. This is the dashboard you’ll work in every day."
          />
        </ScrollReveal>

        <ScrollReveal y={36}>
          <div className="mx-auto mt-14 max-w-5xl">
            <div className="relative rounded-2xl border border-border bg-gradient-to-b from-bg-subtle to-bg p-3 shadow-elevated">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                </div>
                <div className="ml-3 flex-1 rounded-md bg-bg-muted px-3 py-1 text-xs text-fg-muted">
                  app.bizznova.io/dashboard
                </div>
              </div>

              {/* Mock dashboard inside the browser frame */}
              <div className="grid gap-4 p-4 md:grid-cols-3">
                <div className="md:col-span-2 rounded-xl border border-border bg-bg-subtle/40 p-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold">Startup Health</div>
                    <span className="rounded-md bg-brand-100 dark:bg-brand-900/40 px-1.5 py-0.5 text-[10px] text-brand-700 dark:text-brand-300">Live</span>
                  </div>
                  <div className="mt-3 flex items-end gap-6">
                    <div className="text-5xl font-bold tracking-tight">
                      82<span className="text-base text-fg-muted">/100</span>
                    </div>
                    <div className="flex-1 space-y-1.5">
                      {[
                        ['Validation', 88],
                        ['Market', 78],
                        ['Product', 72],
                        ['Execution', 64],
                      ].map(([k, v]) => (
                        <div key={k as string} className="flex items-center gap-2">
                          <span className="w-20 text-xs text-fg-muted">{k}</span>
                          <div className="h-1.5 flex-1 rounded-full bg-bg-muted overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${v}%` }}
                              viewport={{ once: true }}
                              transition={{ duration: 1, ease: [0.32, 0.72, 0, 1] }}
                              className="h-full bg-gradient-to-r from-brand-500 to-violet-500"
                            />
                          </div>
                          <span className="w-8 text-right text-xs">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-gradient-to-br from-brand-500/10 to-violet-500/10 p-4">
                  <div className="text-xs uppercase tracking-wider text-fg-muted">BizzNova Intelligence</div>
                  <div className="mt-2 text-sm font-semibold">Your strongest move right now:</div>
                  <div className="mt-2 text-sm text-fg-muted">Validate pricing with 10 target customers this week.</div>
                  <div className="mt-3 inline-flex items-center gap-2 rounded-md bg-brand-500 px-2.5 py-1.5 text-xs font-medium text-white">
                    Create Tasks <ArrowRight className="h-3 w-3" />
                  </div>
                </div>

                <div className="md:col-span-3 grid grid-cols-3 gap-3">
                  {[
                    ['Open tasks', 7, 'border-brand-500/40'],
                    ['Completed', 12, 'border-success/40'],
                    ['Metrics', 24, 'border-cyan-500/40'],
                  ].map(([label, val, accent]) => (
                    <div key={label as string} className={cn('rounded-xl border bg-bg-subtle/40 p-4', accent)}>
                      <div className="text-xs text-fg-muted">{label as string}</div>
                      <div className="mt-1 text-2xl font-semibold">{val as number}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

/* ---------------------------- Ecosystem ---------------------------- */

const ROLES = [
  { name: 'Ada Lovelace', role: 'Founder · FinTech',   match: 92 },
  { name: 'Alan Turing',  role: 'Mentor · ML',         match: 88 },
  { name: 'Grace Hopper', role: 'Investor · Pre-seed', match: 81 },
  { name: 'Linus T.',     role: 'Co-founder · Eng',    match: 76 },
  { name: 'Margaret H.',  role: 'Mentor · GTM',        match: 73 },
  { name: 'Dennis R.',    role: 'Investor · Seed',     match: 69 },
]

function Ecosystem() {
  return (
    <section id="network" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <ScrollReveal>
          <SectionHeading
            align="center"
            eyebrow="Ecosystem"
            title={<>Founders, mentors, investors — <span className="text-gradient">all in one place.</span></>}
            description="Match by stage, industry, skills, and intent. Real connection flows, not cold DMs."
          />
        </ScrollReveal>

        <StaggerContainer className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ROLES.map((r) => (
            <StaggerItem key={r.name}>
              <TiltCard amount={3}>
                <div className="rounded-2xl border border-border bg-bg-subtle/60 p-5 transition-colors hover:border-brand-400">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-white text-sm font-bold">
                      {r.name.slice(0, 1)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{r.name}</div>
                      <div className="text-xs text-fg-muted">{r.role}</div>
                    </div>
                    <div className="ml-auto text-right">
                      <div className="text-xs text-fg-muted">Match</div>
                      <div className="text-sm font-bold text-brand-500">{r.match}%</div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 rounded-full bg-bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${r.match}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.1, ease: [0.32, 0.72, 0, 1] }}
                      className="h-full bg-gradient-to-r from-brand-500 to-violet-500"
                    />
                  </div>
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  )
}

/* ---------------------------- Final CTA ---------------------------- */

function FinalCta() {
  return (
    <section id="about" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-3xl border border-brand-500/30 bg-gradient-to-br from-brand-500/15 via-bg-subtle to-violet-500/15 p-10 md:p-16 text-center">
            <div className="aurora" />
            <div className="relative z-10">
              <h2 className="text-display-2">
                Your startup has an idea.
                <br />
                <span className="text-gradient">BizzNova turns it into something real.</span>
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-fg-muted">
                Validate, build, measure, grow, fund, and connect — all in one
                intelligent workspace built for the speed of modern founders.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link to="/register">
                  <InteractiveHoverButton
                    text="Start Building"
                    className="border border-brand-500 bg-brand-500 text-white"
                  />
                </Link>
                <Link
                  to="/login"
                  className="text-sm text-fg-muted hover:text-fg inline-flex items-center gap-2 px-4 py-2"
                >
                  Already a member? Sign in <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

/* ---------------------------- Footer ---------------------------- */

function Footer() {
  return (
    <footer className="border-t border-border py-12">
      <div className="mx-auto max-w-7xl px-4 md:px-6 grid md:grid-cols-4 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-glow">
              <span className="font-bold">B</span>
            </div>
            <span className="font-semibold">BizzNova</span>
          </div>
          <p className="mt-3 text-fg-muted">The AI operating system for startups.</p>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-fg-subtle">Product</div>
          <ul className="mt-3 space-y-2 text-fg-muted">
            <li>Idea Intelligence</li>
            <li>Market & Competitors</li>
            <li>Roadmap & Tasks</li>
            <li>Funding</li>
          </ul>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-fg-subtle">Network</div>
          <ul className="mt-3 space-y-2 text-fg-muted">
            <li>Find a mentor</li>
            <li>Investor directory</li>
            <li>Competitions</li>
          </ul>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-fg-subtle">Company</div>
          <ul className="mt-3 space-y-2 text-fg-muted">
            <li>About</li>
            <li>Status</li>
            <li>v0.1.0 prototype</li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-7xl px-4 md:px-6 flex items-center justify-between text-xs text-fg-subtle">
        <span>© {new Date().getFullYear()} BizzNova</span>
        <span className="inline-flex items-center gap-2">
          <Search className="h-3 w-3" />
          <Bell className="h-3 w-3" />
          AI-native · Built with care
        </span>
      </div>
    </footer>
  )
}
