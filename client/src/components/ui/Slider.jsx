import { useId } from 'react'
import { cx } from './cx'

export default function Slider({
  value = 50,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label,
  hint,
  disabled = false,
  formatValue = (v) => v,
  className = '',
  id,
}) {
  const autoId = useId()
  const fieldId = id || autoId
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100
  return (
    <div className={cx('w-full', className)}>
      {(label || hint) && (
        <div className="mb-2 flex items-baseline justify-between gap-3">
          {label && <label htmlFor={fieldId} className="min-w-0 break-words-safe text-sm font-semibold text-ink">{label}</label>}
          <span className="font-mono text-xs font-medium text-violet-300">{formatValue(value)}</span>
        </div>
      )}
      <input
        id={fieldId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={event => onChange?.(Number(event.target.value))}
        aria-valuetext={formatValue(value)}
        className="range-input h-2 w-full cursor-pointer appearance-none rounded-full disabled:opacity-50"
        style={{
          background: `linear-gradient(90deg, #7c5cff 0%, #22d3ee ${pct}%, rgba(255,255,255,.08) ${pct}%, rgba(255,255,255,.08) 100%)`,
        }}
      />
      {hint && <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
    </div>
  )
}
