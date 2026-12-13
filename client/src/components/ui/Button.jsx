import { forwardRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Loader2, Check } from 'lucide-react'
import { cx } from './cx'

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  lime:
    'text-[#0b1206] border-[rgba(163,230,53,.5)] bg-[linear-gradient(135deg,#bef264,#a3e635_45%,#65a30d)] shadow-[0_14px_34px_-14px_rgba(163,230,53,.75)] hover:-translate-y-0.5',
  outline:
    'border border-[var(--glass-border-strong)] bg-transparent text-ink hover:border-[rgba(124,92,255,.5)] hover:bg-[rgba(124,92,255,.1)]',
}

const sizes = {
  sm: 'px-3.5 py-2 text-xs rounded-xl gap-2',
  md: 'px-5 py-3 text-sm rounded-2xl gap-2',
  lg: 'px-7 py-3.5 text-base rounded-2xl gap-2.5',
  icon: 'h-10 w-10 rounded-xl p-0',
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
  leftIcon = null,
  rightIcon = null,
  fullWidth = false,
  ...props
}, ref) {
  const reduce = useReducedMotion()
  const [ripples, setRipples] = useState([])
  const isDisabled = disabled || loading

  const handleClick = (event) => {
    if (isDisabled) return
    if (!reduce) {
      const rect = event.currentTarget.getBoundingClientRect()
      const ripple = { id: Date.now() + Math.random(), x: event.clientX - rect.left, y: event.clientY - rect.top }
      setRipples(list => [...list.slice(-3), ripple])
      window.setTimeout(() => setRipples(list => list.filter(item => item.id !== ripple.id)), 600)
    }
    onClick?.(event)
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      onClick={handleClick}
      whileHover={reduce || isDisabled ? undefined : { y: -2 }}
      whileTap={reduce || isDisabled ? undefined : { y: 1, scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={cx(
        'relative inline-flex select-none items-center justify-center overflow-hidden font-semibold',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        'disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {ripples.map(ripple => (
        <span
          key={ripple.id}
          aria-hidden
          className="pointer-events-none absolute rounded-full bg-white/30"
          style={{
            left: ripple.x - 10,
            top: ripple.y - 10,
            width: 20,
            height: 20,
            animation: 'ripple .6s var(--ease-out) forwards',
          }}
        />
      ))}
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : success ? <Check className="h-4 w-4" aria-hidden /> : leftIcon}
      {children != null && <span>{children}</span>}
      {!loading && !success && rightIcon}
    </motion.button>
  )
})

export default Button
