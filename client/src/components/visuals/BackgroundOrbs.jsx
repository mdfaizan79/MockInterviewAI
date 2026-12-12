import { motion, useReducedMotion } from 'framer-motion'

export default function BackgroundOrbs() {
  const reduce = useReducedMotion()
  if (reduce) return null
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div
        className="absolute -top-24 -left-16 h-72 w-72 rounded-full bg-primary-400/10 blur-3xl dark:bg-primary-500/10"
        animate={{ x: [0, 30, 0], y: [0, 20, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/3 -right-16 h-80 w-80 rounded-full bg-violet-400/10 blur-3xl dark:bg-violet-500/10"
        animate={{ x: [0, -25, 0], y: [0, 30, 0], scale: [1, 1.06, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="absolute inset-0 [perspective:1200px]">
        <div className="absolute left-1/2 top-24 h-64 w-64 -translate-x-1/2 rounded-[2rem] border border-primary-200/20 dark:border-primary-500/10 [transform:rotateX(65deg)_rotateZ(20deg)]" />
      </div>
    </div>
  )
}
