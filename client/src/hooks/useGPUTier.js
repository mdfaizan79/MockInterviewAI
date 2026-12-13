import { useEffect, useState } from 'react'

const readTier = () => {
  if (typeof window === 'undefined') return { tier: 'low', reason: 'ssr', dpr: 1 }
  try {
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

    const cores = navigator.hardwareConcurrency || 4
    const memory = navigator.deviceMemory || 4
    if (cores <= 4 || memory <= 2) return { tier: 'low', reason: 'low-device', dpr: 1 }
    if (cores <= 8) return { tier: 'mid', reason: 'mid-device', dpr: 1.35 }
    return { tier: 'high', reason: 'capable', dpr: 1.75 }
  } catch {
    return { tier: 'low', reason: 'check-failed', dpr: 1 }
  }
}

/** Detects practical WebGL capability without loading a 3D bundle. */
export function useGPUTier() {
  const [capability, setCapability] = useState({ tier: 'low', reason: 'pending', dpr: 1 })

  useEffect(() => {
    let active = true
    const id = window.setTimeout(() => {
      if (active) setCapability(readTier())
    }, 120)
    return () => { active = false; window.clearTimeout(id) }
  }, [])

  return {
    ...capability,
    canRender3D: capability.tier !== 'low',
    maxDpr: capability.dpr,
  }
}

export default useGPUTier
