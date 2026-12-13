import { forwardRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cx } from './cx'

const tones = {
  default: 'btn-icon',
  ghost: 'h-10 w-10 rounded-xl text-ink-muted hover:bg-white/5 hover:text-ink',
  danger: 'h-10 w-10 rounded-xl border border-rose-400/25 bg-rose-400/10 text-rose-300 hover:bg-rose-400/20',
  violet: 'h-10 w-10 rounded-xl border border-violet-400/30 bg-violet-400/12 text-violet-200 hover:bg-violet-400/20',
}

const sizes = {
  sm: 'h-8 w-8 rounded-lg',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
}

const IconButton = forwardRef(function IconButton({
  label,
  children,
  tone = 'default',
  size = 'md',
  className = '',
  active = false,
  ...props
}, ref) {
  const reduce = useReducedMotion()
  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      whileHover={reduce ? undefined : { y: -1 }}
      whileTap={reduce ? undefined : { scale: 0.94 }}
      className={cx(
        'inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
        tones[tone] || tones.default,
        sizes[size],
        active && 'border-violet-400/50 bg-violet-400/15 text-violet-200',
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  )
})

export default IconButton
