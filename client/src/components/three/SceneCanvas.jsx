import { Component, Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, AdaptiveEvents, Preload } from '@react-three/drei'
import { useGPUTier } from '../../hooks/useGPUTier'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities'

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
 * Shared WebGL host. Never renders on low-end/weak devices, phones, mobile
 * Safari, when WebGL is unavailable, or when reduced motion is requested.
 * Unmounts the canvas while off-screen or while the tab is hidden so 3D never
 * burns GPU cycles in the background.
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
  const { lowPower } = useDeviceCapabilities()
  const [failed, setFailed] = useState(false)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(() => (
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden'
  ))
  const hostRef = useRef(null)

  useEffect(() => { setFailed(false) }, [canRender3D])

  useEffect(() => {
    const node = hostRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      entries => setInView(entries[0]?.isIntersecting ?? true),
      { rootMargin: '160px', threshold: 0.01 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', onVisibility)
    onVisibility()
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const disabled = reduce || lowPower || !canRender3D || failed || !inView || !pageVisible

  if (disabled) {
    return (
      <div ref={hostRef} className={className} aria-hidden>
        {fallback}
      </div>
    )
  }

  return (
    <div ref={hostRef} className={className}>
      <CanvasErrorBoundary fallback={<div aria-hidden>{fallback}</div>} onError={() => setFailed(true)}>
        <Canvas
          dpr={[1, Math.min(1.5, maxDpr || 1.5)]}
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
