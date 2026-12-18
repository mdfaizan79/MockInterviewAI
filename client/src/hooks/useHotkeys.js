import { useEffect, useRef } from 'react'

const isEditable = (target) => {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

const hasKeyboard = () => {
  if (typeof window === 'undefined') return false
  const fine = window.matchMedia?.('(any-pointer: fine)').matches
  const hover = window.matchMedia?.('(hover: hover)').matches
  return Boolean(fine || hover)
}

/**
 * Keyboard shortcut registry.
 * Bindings are strings like "mod+k", "shift+?", "1" or arrays of strings.
 * Shortcuts do not fire while the user is typing unless allowInInputs is set.
 * Automatically disabled on touch-only devices without a fine pointer.
 */
export function useHotkeys(bindings, handler, {
  enabled = true,
  allowInInputs = false,
  event: eventName = 'keydown',
  requireKeyboard = true,
} = {}) {
  const handlerRef = useRef(handler)
  handlerRef.current = handler

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined
    if (requireKeyboard && !hasKeyboard()) return undefined

    const onKey = (event) => {
      if (!allowInInputs && isEditable(event.target)) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key.toLowerCase()
      const combo = [
        event.metaKey || event.ctrlKey ? 'mod' : null,
        event.altKey ? 'alt' : null,
        event.shiftKey && key !== '?' ? 'shift' : null,
        key,
      ].filter(Boolean).join('+')

      const matches = (typeof bindings === 'string' ? [bindings] : bindings).some(binding => {
        const normalized = binding.toLowerCase().replace('cmd', 'mod').replace('ctrl', 'mod')
        return normalized === combo || normalized === key
      })

      if (!matches) return
      const handled = handlerRef.current?.(event)
      if (handled !== false) event.preventDefault()
    }

    window.addEventListener(eventName, onKey)
    return () => window.removeEventListener(eventName, onKey)
  }, [bindings, enabled, allowInInputs, eventName, requireKeyboard])
}

export default useHotkeys
