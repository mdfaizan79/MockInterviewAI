import { useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cx } from './cx'

/**
 * Accessible tab bar with arrow-key navigation.
 * tabs: [{ id, label, icon?, count?, disabled? }]
 */
export default function Tabs({
  tabs,
  value,
  onChange,
  label = 'Sections',
  className = '',
  variant = 'pill',
  size = 'md',
}) {
  const refs = useRef({})
  const reduce = useReducedMotion()

  const onKeyDown = (event) => {
    const enabled = tabs.filter(tab => !tab.disabled)
    const index = enabled.findIndex(tab => tab.id === value)
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const delta = event.key === 'ArrowRight' ? 1 : -1
      const next = enabled[(index + delta + enabled.length) % enabled.length]
      if (next) {
        onChange(next.id)
        refs.current[next.id]?.focus()
      }
    }
    if (event.key === 'Home') { event.preventDefault(); onChange(enabled[0].id); refs.current[enabled[0].id]?.focus() }
    if (event.key === 'End') { event.preventDefault(); onChange(enabled.at(-1).id); refs.current[enabled.at(-1).id]?.focus() }
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cx(
        'scrollbar-none flex max-w-full gap-1.5 overflow-x-auto overscroll-x-contain pb-px sm:gap-1',
        variant === 'pill' && 'rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-1',
        variant === 'underline' && 'border-b border-[var(--glass-border)]',
        className,
      )}
    >
      {tabs.map(tab => {
        const selected = tab.id === value
        const Icon = tab.icon
        return (
          <button
            key={tab.id}
            ref={node => { refs.current[tab.id] = node }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            disabled={tab.disabled}
            onClick={() => onChange(tab.id)}
            className={cx(
              'relative flex min-h-11 min-w-11 shrink-0 items-center gap-2 whitespace-nowrap px-3.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] disabled:opacity-40 sm:px-4',
              variant === 'pill' && (size === 'sm' ? 'rounded-xl py-2 text-xs' : 'rounded-xl py-2 text-sm'),
              variant === 'underline' && 'border-b-2 border-transparent py-3 text-sm',
              selected ? 'text-white' : 'text-ink-muted hover:text-ink',
            )}
          >
            {selected && variant === 'pill' && (
              <motion.span
                layoutId={`tabs-${label}`}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(124,92,255,.34),rgba(34,211,238,.14))]"
                aria-hidden
              />
            )}
            {selected && variant === 'underline' && (
              <motion.span
                layoutId={`tabs-underline-${label}`}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]"
                aria-hidden
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
              {tab.label}
              {tab.count != null && (
                <span className={cx('rounded-full px-1.5 py-0.5 font-mono text-[11px]', selected ? 'bg-white/20 text-white' : 'bg-white/[0.07] text-ink-muted')}>
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
