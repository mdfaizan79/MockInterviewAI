import { useEffect, useState } from 'react'

const prefersReducedMotion = () => (
  typeof window !== 'undefined'
  && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
)

const readSaveData = () => {
  if (typeof navigator === 'undefined') return false
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  return Boolean(connection?.saveData)
}

const readTier = () => {
  if (typeof window === 'undefined') return { tier: 'low', reason: 'ssr', dpr: 1 }
  try {
    const width = window.innerWidth || 1280
    const phone = width < 768
    const touch = (navigator.maxTouchPoints || 0) > 0 || window.matchMedia?.('(pointer: coarse)').matches
    const reduce = prefersReducedMotion()
    const saveData = readSaveData()
    const cores = navigator.hardwareConcurrency || 4
    const memory = navigator.deviceMemory || 8
    const maxDpr = phone || touch ? 1.5 : 1.5

    if (reduce) return { tier: 'low', reason: 'reduced-motion', dpr: 1 }
    if (saveData) return { tier: 'low', reason: 'save-data', dpr: 1 }
    if (phone) return { tier: 'low', reason: 'phone', dpr: 1 }
    if (memory <= 4 || cores <= 4) return { tier: 'low', reason: 'low-device', dpr: 1 }

    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return { tier: 'low', reason: 'no-webgl', dpr: 1 }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '') : ''
    const isMobileSafari = /iPhone|iPad|iPod/.test(navigator.userAgent)
      && /Safari/.test(navigator.userAgent)
      && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)

    if (isMobileSafari) return { tier: 'low', reason: 'mobile-safari', dpr: 1 }
    if (/swiftshader|software|basic render/i.test(renderer)) return { tier: 'low', reason: 'software-renderer', dpr: 1 }
    if (cores <= 6) return { tier: 'mid', reason: 'mid-device', dpr: 1.25 }
    return { tier: 'high', reason: 'capable', dpr: Math.min(maxDpr, 1.5) }
  } catch {
    return { tier: 'low', reason: 'check-failed', dpr: 1 }
  }
}

/** Detects practical WebGL capability without loading a 3D bundle. */
export function useGPUTier() {
  const [capability, setCapability] = useState({ tier: 'low', reason: 'pending', dpr: 1 })

  useEffect(() => {
    let active = true
    const run = () => {
      if (active) setCapability(readTier())
    }
    const id = window.setTimeout(run, 40)
    const onResize = () => window.setTimeout(run, 120)
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      active = false
      window.clearTimeout(id)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return {
    ...capability,
    canRender3D: capability.tier !== 'low',
    maxDpr: Math.min(1.5, capability.dpr || 1),
  }
}

export default useGPUTier
