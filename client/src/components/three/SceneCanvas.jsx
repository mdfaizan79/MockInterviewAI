import { Component, Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, AdaptiveEvents, Preload } from '@react-three/drei'
import { useGPUTier } from '../../hooks/useGPUTier'
import { useReducedMotion } from '../../hooks/useReducedMotion'

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) {
    console.warn('3D scene failed, using static fallback:', error?.message)
    this.props.onError?.()
  }
  render() {
    if (this.state.failed) return this.props.fallback || null
    return this.props.children
  }
}

/**
 * Shared WebGL host. Never renders on low-end devices, mobile Safari, when
 * WebGL is unavailable, or when reduced motion is requested.
 */
export default function SceneCanvas({
  children,
  fallback = null,
  className = '',
  camera = { position: [0, 0, 6], fov: 42 },
  onCreated,
  ...props
}) {
  const { canRender3D, maxDpr, tier } = useGPUTier()
  const reduce = useReducedMotion()
  const [failed, setFailed] = useState(false)

  useEffect(() => { setFailed(false) }, [canRender3D])

  if (reduce || !canRender3D || failed) {
    return (
      <div className={className} aria-hidden>
        {fallback}
      </div>
    )
  }

  return (
    <div className={className}>
      <CanvasErrorBoundary fallback={<div aria-hidden>{fallback}</div>} onError={() => setFailed(true)}>
        <Canvas
          dpr={[1, Math.min(1.75, maxDpr || 1.5)]}
          camera={camera}
          gl={{ antialias: tier === 'high', alpha: true, powerPreference: 'high-performance' }}
          onCreated={(state) => {
            state.gl.domElement.addEventListener('webglcontextlost', (event) => {
              event.preventDefault()
              setFailed(true)
            })
            onCreated?.(state)
          }}
          {...props}
        >
          <Suspense fallback={null}>{children}</Suspense>
          <AdaptiveDpr pixelated />
          <AdaptiveEvents />
          <Preload all />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  )
}
