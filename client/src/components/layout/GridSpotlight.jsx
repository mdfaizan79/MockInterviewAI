import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities'

/**
 * Layered ambient background: aurora blobs, grid, dots and a mouse spotlight.
 * Everything is fixed and pointer-events-none so it never affects layout.
 * Pointer tracking rAF + animated blobs are disabled on low-power/reduced
 * motion devices, leaving a light static gradient/grid.
 */
export default function GridSpotlight({ intensity = 1 }) {
  const reduce = useReducedMotion()
  const { lowPower } = useDeviceCapabilities()
  const ref = useRef(null)
  const animated = !reduce && !lowPower

  useEffect(() => {
    if (!animated) return undefined
    const node = ref.current
    if (!node) return undefined
    let frame = 0
    let x = 50
    let y = 20
    let tx = x
    let ty = y
    let visible = document.visibilityState !== 'hidden'
    const onMove = (event) => {
      tx = (event.clientX / window.innerWidth) * 100
      ty = (event.clientY / window.innerHeight) * 100
    }
    const loop = () => {
      if (!visible) return
      x += (tx - x) * 0.06
      y += (ty - y) * 0.06
      node.style.setProperty('--spot-x', `${x}%`)
      node.style.setProperty('--spot-y', `${y}%`)
      frame = requestAnimationFrame(loop)
    }
    const onVisibility = () => {
      visible = document.visibilityState !== 'hidden'
      cancelAnimationFrame(frame)
      if (visible) frame = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    frame = requestAnimationFrame(loop)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(frame)
    }
  }, [animated])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-70 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_35%,#000_35%,transparent_100%)]" />
      <div className="absolute inset-0 bg-dots opacity-40 [mask-image:radial-gradient(ellipse_60%_50%_at_70%_60%,#000,transparent_85%)]" />

      <div
        ref={ref}
        className="absolute inset-0 transition-opacity"
        style={{
          opacity: intensity,
          background: 'radial-gradient(520px circle at var(--spot-x, 50%) var(--spot-y, 20%), rgba(124,92,255,.13), transparent 62%)',
        }}
      />

      {animated && (
        <div className="ambient-heavy">
          <div className="animate-aurora absolute -left-[10%] top-[8%] h-[46vw] w-[46vw] max-h-[620px] max-w-[620px] rounded-full bg-[radial-gradient(circle,rgba(124,92,255,.17),transparent_66%)] blur-2xl" />
          <div className="animate-aurora absolute -right-[8%] top-[34%] h-[40vw] w-[40vw] max-h-[560px] max-w-[560px] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,.12),transparent_66%)] blur-2xl [animation-delay:-6s]" />
          <div className="animate-aurora absolute bottom-[-10%] left-[28%] h-[36vw] w-[36vw] max-h-[520px] max-w-[520px] rounded-full bg-[radial-gradient(circle,rgba(244,114,182,.09),transparent_66%)] blur-2xl [animation-delay:-11s]" />
        </div>
      )}

      <div className="noise absolute inset-0" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-canvas to-transparent" />
    </div>
  )
}
