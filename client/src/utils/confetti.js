import confetti from 'canvas-confetti'

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

const COLORS = ['#6366f1', '#a855f7', '#22d3ee', '#f59e0b', '#34d399', '#fb7185']

/**
 * Celebrate a strong score (>= 80%). Animation is skipped entirely when the
 * user has asked their OS to reduce motion.
 */
export const celebrateScore = (percentage) => {
  if (percentage < 80 || prefersReducedMotion()) return

  confetti({
    particleCount: 130,
    spread: 78,
    startVelocity: 42,
    origin: { y: 0.62 },
    colors: COLORS,
    zIndex: 80,
    disableForReducedMotion: true,
  })

  const timer = setTimeout(() => {
    confetti({ particleCount: 55, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: COLORS, zIndex: 80 })
    confetti({ particleCount: 55, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: COLORS, zIndex: 80 })
  }, 180)

  return () => clearTimeout(timer)
}

/** Small burst when the derived level increases between visits. */
export const celebrateLevelUp = () => {
  if (prefersReducedMotion()) return
  confetti({
    particleCount: 90,
    spread: 70,
    startVelocity: 34,
    origin: { y: 0.45 },
    colors: COLORS,
    zIndex: 80,
    disableForReducedMotion: true,
  })
}
