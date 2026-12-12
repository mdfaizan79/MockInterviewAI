import { forwardRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Loader2, CheckCircle } from 'lucide-react'

const variants = {
  primary: 'text-white border-white/25 shadow-[0_10px_24px_-10px_rgba(124,92,255,.8),inset_0_1px_0_rgba(255,255,255,.35)] hover:shadow-[0_16px_30px_-12px_rgba(59,167,255,.75),inset_0_1px_0_rgba(255,255,255,.4)] bg-[linear-gradient(180deg,rgba(255,255,255,.22),transparent_42%),linear-gradient(135deg,#5B3DF0_0%,#2A6FD0_100%)]',
  secondary: 'bg-panel/90 dark:bg-white/[0.06] text-ink dark:text-ink-dark border-ink/10 dark:border-white/10 shadow-[0_8px_20px_-14px_rgba(11,16,32,.35),inset_0_1px_0_rgba(255,255,255,.8)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,.08)] hover:border-accent-violet/50 dark:hover:border-accent-blue/40',
  outline: 'bg-transparent text-primary-700 dark:text-primary-300 border-primary-300/70 dark:border-accent-violet/40 hover:bg-primary-50/80 dark:hover:bg-accent-violet/10',
  danger: 'bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_10px_24px_-10px_rgba(225,29,72,.7),inset_0_1px_0_rgba(255,255,255,.3)] border-rose-500/40 hover:shadow-[0_16px_30px_-12px_rgba(225,29,72,.8)]',
  ghost: 'bg-transparent text-ink-muted dark:text-ink-muted-dark border-transparent hover:bg-ink/5 dark:hover:bg-white/[0.06]',
}

const sizes = {
  sm: 'px-3.5 py-2 text-sm rounded-xl gap-2',
  md: 'px-5 py-3 text-sm rounded-2xl gap-2',
  lg: 'px-7 py-4 text-base rounded-2xl gap-2.5',
  icon: 'p-2.5 rounded-xl',
}

const Button = forwardRef(function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  success = false,
  disabled = false,
  className = '',
  type = 'button',
  onClick,
  ...props
}, ref) {
  const reduce = useReducedMotion()
  const [ripples, setRipples] = useState([])
  const isDisabled = disabled || loading

  const handleClick = (e) => {
    if (isDisabled) return
    if (!reduce) {
      const rect = e.currentTarget.getBoundingClientRect()
      const ripple = { id: Date.now() + Math.random(), x: e.clientX - rect.left, y: e.clientY - rect.top }
      setRipples(r => [...r, ripple])
      setTimeout(() => setRipples(r => r.filter(x => x.id !== ripple.id)), 550)
    }
    onClick?.(e)
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      onClick={handleClick}
      whileHover={reduce || isDisabled ? undefined : { y: -2 }}
      whileTap={reduce || isDisabled ? undefined : { y: 1, scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 400, damping: 24 }}
      className={[
        'relative inline-flex items-center justify-center font-semibold border overflow-hidden select-none transition-[box-shadow,background-color,border-color,color,opacity] duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet focus-visible:ring-offset-2 focus-visible:ring-offset-canvas dark:focus-visible:ring-offset-canvas-dark',
        'disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className,
      ].join(' ')}
      {...props}
    >
      {/* shine */}
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_20%,rgba(255,255,255,.28)_45%,transparent_70%)] opacity-60" />
      {/* ripples */}
      {ripples.map(r => (
        <span key={r.id} aria-hidden className="pointer-events-none absolute rounded-full bg-white/35 animate-[ripple_.55s_ease-out]" style={{ left: r.x - 10, top: r.y - 10, width: 20, height: 20 }} />
      ))}
      <span className={`inline-flex items-center gap-2 ${loading || success ? 'opacity-90' : ''}`}>
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : success ? <CheckCircle className="w-4 h-4" /> : null}
        {children}
      </span>
    </motion.button>
  )
})

export default Button
