import { useCallback, useEffect, useRef, useState } from 'react'
import { resultsAPI, messageFrom } from '../services/api'

const DEFAULT_TIMEOUT = 6 * 60 * 1000

/**
 * Fetches an evaluated report with exponential-backoff polling while the
 * server is still evaluating. Fails softly after `timeout` so the UI can
 * offer a retry instead of spinning forever.
 */
export function useResultsPolling(sessionId, options = {}) {
  const {
    initialDelay = 1200,
    maxDelay = 15000,
    timeout = DEFAULT_TIMEOUT,
  } = options

  const [data, setData] = useState(null)
  const [phase, setPhase] = useState('loading') // loading | polling | ready | failed
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [nonce, setNonce] = useState(0)

  const activeRef = useRef(false)
  const timerRef = useRef(null)
  const startedRef = useRef(0)
  const failuresRef = useRef(0)

  useEffect(() => {
    if (!sessionId) return undefined
    activeRef.current = true
    startedRef.current = Date.now()
    failuresRef.current = 0
    setPhase('loading')
    setError('')
    setNote('')

    let schedule = () => {}

    const fail = (message) => {
      if (!activeRef.current) return
      setPhase('failed')
      setError(message)
    }

    const tick = async () => {
      if (!activeRef.current) return
      try {
        const response = await resultsAPI.get(sessionId)
        if (!activeRef.current) return
        failuresRef.current = 0

        if (response.data?.results) {
          setData(response.data)
          setNote('')
          setPhase('ready')
          return
        }
        if (response.data?.status === 'failed') {
          fail(response.data.message || 'The AI evaluation failed. Start a new interview and try again.')
          return
        }
        if (Date.now() - startedRef.current > timeout) {
          fail('Evaluation is taking longer than expected. Your answers are safe — retry in a moment.')
          return
        }

        setPhase('polling')
        setNote(response.data?.status === 'submitted'
          ? 'AI is still evaluating your answers…'
          : 'Preparing your report…')
        schedule(initialDelay)
      } catch (requestError) {
        if (!activeRef.current) return
        failuresRef.current += 1
        const status = requestError?.response?.status
        if (status === 403 || status === 404) {
          fail(messageFrom(requestError, 'This report could not be found.'))
          return
        }
        if (failuresRef.current >= 4 || Date.now() - startedRef.current > timeout) {
          fail(messageFrom(requestError, 'We could not load this result. Check your connection and try again.'))
          return
        }
        schedule(Math.min(maxDelay, initialDelay * 2 ** Math.min(4, failuresRef.current - 1)))
      }
    }

    schedule = (delay) => {
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(tick, delay)
    }

    tick()

    return () => {
      activeRef.current = false
      window.clearTimeout(timerRef.current)
    }
  }, [sessionId, initialDelay, maxDelay, timeout, nonce])

  const retry = useCallback(() => {
    setData(null)
    setError('')
    setPhase('loading')
    setNonce(value => value + 1)
  }, [])

  return { data, phase, note, error, retry }
}

export default useResultsPolling
