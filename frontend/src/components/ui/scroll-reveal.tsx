import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/utils'

type Props = {
  children: React.ReactNode
  delay?: number
  y?: number
  className?: string
  as?: 'div' | 'section' | 'article' | 'header' | 'li' | 'span'
} & Omit<HTMLMotionProps<'div'>, 'children' | 'className'>

export function ScrollReveal({
  children,
  delay = 0,
  y = 24,
  className,
  as = 'div',
  ...rest
}: Props) {
  const reduced = useReducedMotion()
  const Cmp = motion[as] as any
  return (
    <Cmp
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay, ease: [0.32, 0.72, 0, 1] }}
      className={cn(className)}
      {...rest}
    >
      {children}
    </Cmp>
  )
}
