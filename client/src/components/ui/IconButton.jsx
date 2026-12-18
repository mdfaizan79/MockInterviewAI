import { forwardRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cx } from './cx'
import { useMediaQuery } from '../../hooks/useMediaQuery'

const tones = {
  default: 'btn-icon',
  ghost: 'h-11 w-11 rounded-xl text-ink-muted hover:bg-white/5 hover:text-ink',
  danger: 'h-11 w-11 rounded-xl border border-rose-400/25 bg-rose-400/10 text-rose-300 hover:bg-rose-400/20',
  violet: 'h-11 w-11 rounded-xl border border-violet-400/30 bg-violet-400/12 text-violet-200 hover:bg-violet-400/20',
}

const sizes = {
  sm: 'h-11 w-11 min-h-11 min-w-11 rounded-xl',
  md: 'h-11 w-11 min-h-11 min-w-11 rounded-xl',
  lg: 'h-12 w-12 min-h-12 min-w-12 rounded-2xl',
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
  const fineHover = useMediaQuery('(hover: hover) and (pointer: fine)')
  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      whileHover={reduce || !fineHover ? undefined : { y: -1 }}
      whileTap={reduce ? undefined : { scale: 0.94 }}
      className={cx(
        'inline-flex min-h-11 min-w-11 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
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
