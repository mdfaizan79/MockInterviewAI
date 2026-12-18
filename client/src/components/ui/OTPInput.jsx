import { useEffect, useRef, useState } from 'react'
import { cx } from './cx'

/**
 * 6-box OTP field with auto-advance, paste support and auto-submit.
 * Values are kept as a string so parents can post them directly.
 */
export default function OTPInput({
  length = 6,
  value = '',
  onChange,
  onComplete,
  disabled = false,
  error = false,
  autoFocus = true,
  label = 'One-time password',
}) {
  const refs = useRef([])
  const [digits, setDigits] = useState(() => {
    const chars = String(value || '').replace(/\D/g, '').slice(0, length).split('')
    return Array.from({ length }, (_, index) => chars[index] || '')
  })

  useEffect(() => {
    const chars = String(value || '').replace(/\D/g, '').slice(0, length).split('')
    setDigits(Array.from({ length }, (_, index) => chars[index] || ''))
  }, [value, length])

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus()
  }, [autoFocus])

  const commit = (next) => {
    const joined = next.join('')
    onChange?.(joined)
    if (joined.length === length && next.every(Boolean)) onComplete?.(joined)
  }

  const setAt = (index, char) => {
    const next = [...digits]
    next[index] = char
    setDigits(next)
    commit(next)
    return next
  }

  const handleChange = (index, raw) => {
    const cleaned = raw.replace(/\D/g, '')
    if (!cleaned) { setAt(index, ''); return }
    if (cleaned.length > 1) {
      const next = [...digits]
      for (let offset = 0; offset < cleaned.length && index + offset < length; offset += 1) {
        next[index + offset] = cleaned[offset]
      }
      setDigits(next)
      commit(next)
      const focusAt = Math.min(index + cleaned.length, length - 1)
      refs.current[focusAt]?.focus()
      return
    }
    setAt(index, cleaned)
    if (index < length - 1) refs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (digits[index]) { setAt(index, ''); return }
      if (index > 0) {
        refs.current[index - 1]?.focus()
        setAt(index - 1, '')
      }
    }
    if (event.key === 'ArrowLeft' && index > 0) { event.preventDefault(); refs.current[index - 1]?.focus() }
    if (event.key === 'ArrowRight' && index < length - 1) { event.preventDefault(); refs.current[index + 1]?.focus() }
  }

  const handlePaste = (event) => {
    event.preventDefault()
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    const next = Array.from({ length }, (_, index) => pasted[index] || '')
    setDigits(next)
    commit(next)
    refs.current[Math.min(pasted.length, length - 1)]?.focus()
  }

  return (
    <div className="w-full min-w-0">
      <div
        role="group"
        aria-label={label}
        className={cx('flex w-full min-w-0 items-center justify-between gap-1.5 xs:gap-2 sm:gap-2.5', error && 'animate-shake')}
        onPaste={handlePaste}
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={node => { refs.current[index] = node }}
            value={digit}
            onChange={event => handleChange(index, event.target.value)}
            onKeyDown={event => handleKeyDown(index, event)}
            onFocus={event => event.target.select()}
            disabled={disabled}
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            enterKeyHint={index === length - 1 ? 'done' : 'next'}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${index + 1} of ${length}`}
            aria-invalid={error || undefined}
            maxLength={1}
            className={cx(
              'h-14 min-h-14 w-0 min-w-0 flex-1 basis-0 rounded-xl border bg-white/[0.04] px-0 text-center font-mono text-2xl font-semibold text-ink outline-none transition sm:rounded-2xl',
              'border-[var(--glass-border)] focus:border-[rgba(124,92,255,.75)] focus:bg-[rgba(124,92,255,.08)] focus:ring-2 focus:ring-[rgba(124,92,255,.28)]',
              'disabled:opacity-50',
              digit && 'border-[rgba(124,92,255,.45)] bg-[rgba(124,92,255,.08)]',
              error && 'border-rose-500/70',
            )}
          />
        ))}
      </div>
    </div>
  )
}
