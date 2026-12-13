import { motion, useReducedMotion } from 'framer-motion'
import { useLocation } from 'react-router-dom'

/** Consistent route enter animation. Exit is intentionally skipped to avoid scroll jumps. */
export default function PageTransition({ children, className = '' }) {
  const reduce = useReducedMotion()
  const location = useLocation()
  return (
    <motion.div
      key={location.pathname}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
