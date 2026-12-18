import { useEffect, useState } from 'react'

const QUERIES = {
  xs: '(min-width: 360px)',
  sm: '(min-width: 640px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
  xl: '(min-width: 1280px)',
  '2xl': '(min-width: 1536px)',
  '3xl': '(min-width: 1920px)',
}

const readWidth = () => {
  if (typeof window === 'undefined') return 1280
  return window.innerWidth || document.documentElement.clientWidth || 1280
}

const readHeight = () => {
  if (typeof window === 'undefined') return 800
  return window.innerHeight || document.documentElement.clientHeight || 800
}

/**
 * Reactive breakpoint + orientation helper matching tailwind.config.js:
 * xs 360, sm 640, md 768, lg 1024, xl 1280, 2xl 1536, 3xl 1920.
 */
export function useBreakpoint() {
  const [snapshot, setSnapshot] = useState(() => {
    const width = readWidth()
    const height = readHeight()
    if (typeof window === 'undefined' || !window.matchMedia) {
      return {
        width, height, orientation: 'landscape',
        xs: width >= 360, sm: width >= 640, md: width >= 768, lg: width >= 1024,
        xl: width >= 1280, '2xl': width >= 1536, '3xl': width >= 1920,
      }
    }
    const matches = Object.fromEntries(
      Object.entries(QUERIES).map(([key, query]) => [key, window.matchMedia(query).matches]),
    )
    return {
      width,
      height,
      orientation: width > height ? 'landscape' : 'portrait',
      ...matches,
    }
  })

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const media = Object.entries(QUERIES).map(([key, query]) => [key, window.matchMedia(query)])
    let frame = 0
    const update = () => {
      const width = readWidth()
      const height = readHeight()
      const next = {
        width,
        height,
        orientation: width > height ? 'landscape' : 'portrait',
      }
      for (const [key, mql] of media) next[key] = mql.matches
      setSnapshot(prev => (
        prev.width === next.width
        && prev.height === next.height
        && prev.orientation === next.orientation
        && Object.keys(QUERIES).every(key => prev[key] === next[key])
          ? prev
          : next
      ))
    }
    const schedule = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(update)
    }
    for (const [, mql] of media) mql.addEventListener?.('change', schedule)
    window.addEventListener('resize', schedule, { passive: true })
    window.addEventListener('orientationchange', schedule)
    update()
    return () => {
      window.cancelAnimationFrame(frame)
      for (const [, mql] of media) mql.removeEventListener?.('change', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('orientationchange', schedule)
    }
  }, [])

  return {
    ...snapshot,
    isPhone: snapshot.width < 640,
    isMobile: snapshot.width < 768,
    isTablet: snapshot.width >= 768 && snapshot.width < 1024,
    isDesktop: snapshot.width >= 1024,
    isWide: snapshot.width >= 1536,
    coarse: false,
  }
}

export default useBreakpoint
