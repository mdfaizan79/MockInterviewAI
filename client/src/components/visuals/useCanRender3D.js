import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities'

/**
 * Decides whether a heavy WebGL visual may render. Static fallback is used on
 * phones, reduced motion, Save-Data, weak devices (<=4GB / <=4 cores), missing
 * WebGL or low-power mode.
 */
export function useCanRender3D() {
  const caps = useDeviceCapabilities()
  return {
    ready: true,
    allowed: caps.webgl && !caps.reducedMotion && !caps.lowPower,
    reducedMotion: caps.reducedMotion,
    weak: caps.lowPower,
    lowPower: caps.lowPower,
    webgl: caps.webgl,
  }
}

export default useCanRender3D
