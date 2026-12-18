import { useRef } from 'react'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { cx } from './cx'

/**
 * CSS/Framer tilt card — no WebGL. Disabled on touch devices and for users
 * who prefer reduced motion.
 */
export default function TiltCard({
  children,
  className = '',
  intensity = 8,
  glare = true,
  ...props
}) {
  const reduce = useReducedMotion()
  const ref = useRef(null)
  const rotateX = useSpring(useMotionValue(0), { stiffness: 260, damping: 24 })
  const rotateY = useSpring(useMotionValue(0), { stiffness: 260, damping: 24 })
  const glareX = useMotionValue(50)
  const glareY = useMotionValue(50)
  const glareBackground = useMotionTemplate`radial-gradient(340px circle at ${glareX}% ${glareY}%, rgba(255,255,255,.16), transparent 45%)`

  const enabled = !reduce && typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches

  const handleMove = (event) => {
    if (!enabled || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    rotateY.set((px - 0.5) * intensity * 2)
    rotateX.set((0.5 - py) * intensity * 2)
    glareX.set(px * 100)
    glareY.set(py * 100)
  }

  const reset = () => { rotateX.set(0); rotateY.set(0); glareX.set(50); glareY.set(50) }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      style={enabled ? { rotateX, rotateY, transformPerspective: 900 } : undefined}
      className={cx('relative [transform-style:preserve-3d]', className)}
      {...props}
    >
      {children}
      {enabled && glare && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glareBackground }}
        />
      )}
    </motion.div>
  )
}
