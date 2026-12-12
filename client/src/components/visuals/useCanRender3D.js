import { useEffect, useState } from 'react'

let cachedWebGL = null

const supportsWebGL = () => {
  if (cachedWebGL !== null) return cachedWebGL
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    cachedWebGL = Boolean(gl)
  } catch {
    cachedWebGL = false
  }
  return cachedWebGL
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const isWeakDevice = () => {
  if (typeof navigator === 'undefined') return false
  const memory = Number(navigator.deviceMemory || 0) // GB, Chromium only
  const cores = Number(navigator.hardwareConcurrency || 0)
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  const saveData = Boolean(connection?.saveData)
  const slowNetwork = /2g/.test(String(connection?.effectiveType || ''))
  const smallScreen = typeof window !== 'undefined' ? window.innerWidth < 768 : false
  const lowMemory = memory > 0 && memory <= 4
  const lowCores = cores > 0 && cores <= 4
  return saveData || slowNetwork || (smallScreen && (lowMemory || lowCores))
}

export function useCanRender3D() {
  const [state, setState] = useState(() => ({
    ready: false,
    allowed: false,
    reducedMotion: false,
    weak: false,
    webgl: false,
  }))

  useEffect(() => {
    const reducedMotion = prefersReducedMotion()
    const weak = isWeakDevice()
    const webgl = supportsWebGL()
    setState({
      ready: true,
      allowed: webgl && !reducedMotion && !weak,
      reducedMotion,
      weak,
      webgl,
    })
  }, [])

  return state
}
