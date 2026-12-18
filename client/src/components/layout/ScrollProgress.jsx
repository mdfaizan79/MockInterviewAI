import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { useReducedMotion } from '../../hooks/useReducedMotion'

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const reduce = useReducedMotion()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 })
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const unsubscribe = scrollYProgress.on('change', value => setVisible(value > 0.01 && value < 0.995))
    return () => unsubscribe()
  }, [scrollYProgress])

  return (
    <motion.div
      aria-hidden
      style={{ scaleX: reduce ? scrollYProgress : scaleX }}
      className="fixed inset-x-0 top-0 z-[85] h-[2px] origin-left bg-[linear-gradient(90deg,#7c5cff,#22d3ee_45%,#a3e635_72%,#f472b6)] shadow-[0_0_14px_rgba(124,92,255,.7)] transition-opacity"
      animate={{ opacity: visible ? 1 : 0 }}
    />
  )
}
