import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'

/** Count-up number that only animates when it enters the viewport. */
export default function AnimatedNumber({
  value = 0,
  duration = 1200,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
  as: Tag = 'span',
}) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(reduce ? value : 0)
  const nodeRef = useRef(null)
  const startedRef = useRef(false)

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return undefined
    const target = Number(value) || 0
    if (reduce) { setDisplay(target); return undefined }

    const run = () => {
      if (startedRef.current) return
      startedRef.current = true
      const start = performance.now()
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - progress, 3)
        setDisplay(target * eased)
        if (progress < 1) requestAnimationFrame(tick)
        else setDisplay(target)
      }
      requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) { run(); observer.disconnect() }
    }, { threshold: 0.2 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [value, duration, reduce])

  return (
    <Tag ref={nodeRef} className={className} aria-label={`${prefix}${Number(value).toFixed(decimals)}${suffix}`}>
      {prefix}{display.toFixed(decimals)}{suffix}
    </Tag>
  )
}

export function useCountUp(value, duration = 1000) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(reduce ? value : 0)
  useEffect(() => {
    if (reduce) { setDisplay(value); return undefined }
    let frame
    const start = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration)
      setDisplay(value * (1 - Math.pow(1 - p, 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration, reduce])
  return display
}
