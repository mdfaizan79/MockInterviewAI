import { useEffect, useState } from 'react'

const readSaveData = () => {
  if (typeof navigator === 'undefined') return false
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  return Boolean(connection?.saveData)
}

let cachedWebGL
export const detectWebGL = () => {
  if (cachedWebGL !== undefined) return cachedWebGL
  if (typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    cachedWebGL = Boolean(gl)
  } catch {
    cachedWebGL = false
  }
  return cachedWebGL
}

const readCapabilities = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      touch: false, coarse: false, fine: true, hover: false, reducedMotion: false,
      saveData: false, webgl: false, deviceMemory: 8, hardwareConcurrency: 8,
      width: 1280, height: 800, orientation: 'landscape', lowPower: false,
    }
  }
  const touchPoints = Number(navigator.maxTouchPoints || 0)
  const coarse = window.matchMedia?.('(pointer: coarse)').matches || false
  const fine = window.matchMedia?.('(any-pointer: fine)').matches || false
  const hover = window.matchMedia?.('(hover: hover)').matches || false
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
  const saveData = readSaveData()
  const webgl = detectWebGL()
  const memory = Number(navigator.deviceMemory || 8)
  const cores = Number(navigator.hardwareConcurrency || 8)
  const width = window.innerWidth || document.documentElement.clientWidth || 1280
  const height = window.innerHeight || document.documentElement.clientHeight || 800
  const touch = touchPoints > 0 || coarse
  const phone = width < 768
  const lowPower = Boolean(
    reducedMotion
    || saveData
    || !webgl
    || memory <= 4
    || cores <= 4
    || (phone && touch)
    || phone,
  )
  return {
    touch,
    coarse: coarse || (touch && !fine),
    fine,
    hover: hover && !coarse,
    reducedMotion,
    saveData,
    webgl,
    deviceMemory: memory,
    hardwareConcurrency: cores,
    width,
    height,
    orientation: width > height ? 'landscape' : 'portrait',
    lowPower,
  }
}

/**
 * Device capability snapshot used to choose 3D vs static visuals, clamp DPR,
 * gate hover interactions and enable the global low-power CSS mode.
 */
export function useDeviceCapabilities() {
  const [caps, setCaps] = useState(readCapabilities)

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    let frame = 0
    const update = () => {
      const next = readCapabilities()
      setCaps(prev => {
        const keys = Object.keys(next)
        if (keys.every(key => prev[key] === next[key])) return prev
        return next
      })
    }
    const schedule = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(update)
    }
    const mqls = [
      '(pointer: coarse)', '(hover: hover)', '(prefers-reduced-motion: reduce)',
    ].map(query => window.matchMedia?.(query)).filter(Boolean)
    mqls.forEach(mql => mql.addEventListener?.('change', schedule))
    window.addEventListener('resize', schedule, { passive: true })
    window.addEventListener('orientationchange', schedule)
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
    connection?.addEventListener?.('change', schedule)
    update()
    return () => {
      window.cancelAnimationFrame(frame)
      mqls.forEach(mql => mql.removeEventListener?.('change', schedule))
      window.removeEventListener('resize', schedule)
      window.removeEventListener('orientationchange', schedule)
      connection?.removeEventListener?.('change', schedule)
    }
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    document.documentElement.dataset.lowPower = caps.lowPower ? 'true' : 'false'
    return () => { delete document.documentElement.dataset.lowPower }
  }, [caps.lowPower])

  return caps
}

export default useDeviceCapabilities
