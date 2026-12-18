/**
 * Jump-free body scroll lock used by modals, drawers, sheets and palettes.
 * Uses position: fixed with the current scroll offset so iOS/Android do not
 * lose their place while an overlay is open.
 */
let lockCount = 0
let saved = null

export function lockScroll() {
  if (typeof document === 'undefined') return
  lockCount += 1
  if (lockCount > 1) return
  const body = document.body
  const scrollY = window.scrollY || window.pageYOffset || 0
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
  saved = {
    scrollY,
    overflow: body.style.overflow,
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    paddingRight: body.style.paddingRight,
  }
  body.style.overflow = 'hidden'
  body.style.position = 'fixed'
  body.style.top = `-${scrollY}px`
  body.style.left = '0'
  body.style.right = '0'
  body.style.width = '100%'
  if (scrollbarWidth > 0) {
    const current = parseFloat(window.getComputedStyle(body).paddingRight) || 0
    body.style.paddingRight = `${current + scrollbarWidth}px`
  }
}

export function unlockScroll() {
  if (typeof document === 'undefined') return
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount > 0 || !saved) return
  const body = document.body
  const { scrollY } = saved
  body.style.overflow = saved.overflow
  body.style.position = saved.position
  body.style.top = saved.top
  body.style.left = saved.left
  body.style.right = saved.right
  body.style.width = saved.width
  body.style.paddingRight = saved.paddingRight
  saved = null
  window.scrollTo(0, scrollY)
}

export default { lockScroll, unlockScroll }
