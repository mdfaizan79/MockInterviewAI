import { useEffect, useRef, useState } from 'react'

export function useInView({ threshold = 0.2, once = true, rootMargin } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') { setInView(true); return undefined }
    const options = { threshold }
    if (rootMargin != null) options.rootMargin = rootMargin
    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) {
        setInView(true)
        if (once) observer.disconnect()
      } else if (!once) setInView(false)
    }, options)
    observer.observe(node)
    return () => observer.disconnect()
  }, [threshold, once, rootMargin])

  return [ref, inView]
}

export default useInView
