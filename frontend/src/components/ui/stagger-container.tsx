import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/utils'

type Props = {
  children: React.ReactNode
  className?: string
  delayChildren?: number
  staggerChildren?: number
} & Omit<HTMLMotionProps<'div'>, 'children' | 'className'>

export function StaggerContainer({
  children,
  className,
  delayChildren = 0.1,
  staggerChildren = 0.07,
  ...rest
}: Props) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={{
        hidden: {},
        visible: {
          transition: reduced ? { staggerChildren: 0 } : { staggerChildren, delayChildren },
        },
      }}
      className={cn(className)}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  y = 16,
  ...rest
}: {
  children: React.ReactNode
  className?: string
  y?: number
} & HTMLMotionProps<'div'>) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y },
        visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.32, 0.72, 0, 1] } },
      }}
      className={cn(className)}
      {...rest}
    >
      {children}
    </motion.div>
  )
}
