import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useIsTouch, useMediaQuery } from '../../hooks/useMediaQuery'
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities'

/**
 * Desktop-only cursor glow. Position is updated on rAF to avoid layout churn.
 * Hidden for touch devices, coarse/no-hover pointers, low-power devices and
 * reduced-motion users.
 */
export default function CursorGlow() {
  const reduce = useReducedMotion()
  const touch = useIsTouch()
  const fineHover = useMediaQuery('(hover: hover) and (pointer: fine)')
  const { lowPower } = useDeviceCapabilities()
  const dotRef = useRef(null)
  const haloRef = useRef(null)
  const enabled = !reduce && !touch && !lowPower && fineHover

  useEffect(() => {
    if (!enabled) return undefined
    let targetX = window.innerWidth / 2
    let targetY = window.innerHeight / 2
    let haloX = targetX
    let haloY = targetY
    let frame
    let hovering = false
    let visible = document.visibilityState !== 'hidden'

    const onMove = (event) => {
      targetX = event.clientX
      targetY = event.clientY
      if (dotRef.current) dotRef.current.style.transform = `translate3d(${targetX - 6}px, ${targetY - 6}px, 0)`
      const interactive = event.target.closest?.('a, button, [role="button"], input, textarea, select')
      const next = Boolean(interactive)
      if (next !== hovering) {
        hovering = next
        if (haloRef.current) {
          haloRef.current.style.width = next ? '84px' : '340px'
          haloRef.current.style.height = next ? '84px' : '340px'
          haloRef.current.style.opacity = next ? '0.85' : '0.5'
        }
      }
    }

    const loop = () => {
      if (!visible) return
      haloX += (targetX - haloX) * 0.09
      haloY += (targetY - haloY) * 0.09
      if (haloRef.current) {
        const rect = haloRef.current.getBoundingClientRect()
        haloRef.current.style.transform = `translate3d(${haloX - rect.width / 2}px, ${haloY - rect.height / 2}px, 0)`
      }
      frame = requestAnimationFrame(loop)
    }

    const onVisibility = () => {
      visible = document.visibilityState !== 'hidden'
      if (visible) {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(loop)
      } else {
        cancelAnimationFrame(frame)
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    frame = requestAnimationFrame(loop)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(frame)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] hidden lg:block">
      <span
        ref={haloRef}
        className="absolute left-0 top-0 h-[340px] w-[340px] rounded-full opacity-50 blur-[52px] transition-[width,height,opacity] duration-300"
        style={{ background: 'radial-gradient(circle, rgba(124,92,255,.34), rgba(34,211,238,.12) 45%, transparent 68%)' }}
      />
      <span ref={dotRef} className="absolute left-0 top-0 h-3 w-3 rounded-full bg-white/80 mix-blend-screen shadow-[0_0_12px_rgba(255,255,255,.8)]" />
    </div>
  )
}
