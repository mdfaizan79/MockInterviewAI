import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Mic, Square } from 'lucide-react'
import Button from '../ui/Button'
import { cx } from '../ui/cx'

const TEST_SECONDS = 8

export default function MicTester() {
  const [status, setStatus] = useState('idle') // idle | testing | done | error
  const [level, setLevel] = useState(0)
  const [message, setMessage] = useState('')
  const streamRef = useRef(null)
  const contextRef = useRef(null)
  const frameRef = useRef(0)
  const timerRef = useRef(0)
  const aliveRef = useRef(true)

  const stop = useCallback((nextStatus = 'done') => {
    window.clearTimeout(timerRef.current)
    window.cancelAnimationFrame(frameRef.current)
    if (streamRef.current) {
      streamRef.current.getTracks?.().forEach(track => {
        try { track.stop() } catch { /* already stopped */ }
      })
      streamRef.current = null
    }
    if (contextRef.current) {
      contextRef.current.close?.().catch?.(() => {})
      contextRef.current = null
    }
    if (!aliveRef.current) return
    setLevel(0)
    setStatus(current => (current === 'testing' ? nextStatus : current))
  }, [])

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      window.clearTimeout(timerRef.current)
      window.cancelAnimationFrame(frameRef.current)
      streamRef.current?.getTracks?.().forEach(track => {
        try { track.stop() } catch { /* already stopped */ }
      })
      streamRef.current = null
      contextRef.current?.close?.().catch?.(() => {})
      contextRef.current = null
    }
  }, [])

  const test = async () => {
    if (status === 'testing') {
      stop()
      setMessage('Microphone test stopped.')
      return
    }

    setStatus('testing')
    setMessage('')
    setLevel(0)

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('error')
      setMessage('This browser cannot access the microphone. You can still type your answers.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!aliveRef.current) {
        stream.getTracks?.().forEach(track => track.stop())
        return
      }
      streamRef.current = stream

      const AudioContext = window.AudioContext || window.webkitAudioContext
      if (AudioContext) {
        const context = new AudioContext()
        contextRef.current = context
        const source = context.createMediaStreamSource(stream)
        const analyser = context.createAnalyser()
        analyser.fftSize = 512
        source.connect(analyser)
        const data = new Uint8Array(analyser.fftSize)

        const tick = () => {
          if (!aliveRef.current || !streamRef.current) return
          analyser.getByteTimeDomainData(data)
          let sum = 0
          for (const sample of data) {
            const value = (sample - 128) / 128
            sum += value * value
          }
          const rms = Math.sqrt(sum / data.length)
          setLevel(Math.min(100, Math.round(rms * 320)))
          frameRef.current = window.requestAnimationFrame(tick)
        }
        tick()
      }

      timerRef.current = window.setTimeout(() => {
        stop()
        if (aliveRef.current) setMessage('Microphone works. Your level meter stopped after a few seconds.')
      }, TEST_SECONDS * 1000)
    } catch (error) {
      const denied = ['NotAllowedError', 'SecurityError'].includes(error?.name)
      const missing = ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError'].includes(error?.name)
      setStatus('error')
      setMessage(denied
        ? 'Microphone permission was denied. Allow it in your browser settings, or type answers instead.'
        : missing
          ? 'No microphone was found. Connect one, or type answers instead.'
          : 'The microphone could not be tested. You can still type your answers.')
    }
  }

  return (
    <div className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Test your microphone</p>
          <p className="mt-0.5 text-xs text-ink-muted">A short check. Nothing is recorded or uploaded.</p>
        </div>
        <span className={cx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
          status === 'done' ? 'border-lime-400/25 bg-lime-400/10 text-lime-300'
            : status === 'error' ? 'border-rose-400/25 bg-rose-400/10 text-rose-300'
              : 'border-white/10 bg-white/[0.04] text-ink-muted',
        )}>
          {status === 'done' ? <CheckCircle2 className="h-4 w-4" aria-hidden />
            : status === 'error' ? <AlertCircle className="h-4 w-4" aria-hidden />
              : <Mic className="h-4 w-4" aria-hidden />}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2" aria-hidden>
        {Array.from({ length: 18 }, (_, index) => {
          const threshold = (index + 1) * (100 / 18)
          const active = status === 'testing' && level >= threshold
          return (
            <span
              key={index}
              className={cx(
                'h-6 flex-1 rounded-full transition-colors',
                active ? 'bg-gradient-to-t from-violet-500 to-cyan-300' : 'bg-white/[0.07]',
              )}
            />
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={status === 'testing' ? 'danger' : 'secondary'}
          onClick={test}
          loading={false}
        >
          {status === 'testing' ? <><Square className="h-3.5 w-3.5" /> Stop test</> : <><Mic className="h-3.5 w-3.5" /> Test microphone</>}
        </Button>
        {status === 'testing' && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300" role="status" aria-live="polite">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Listening… {Math.min(100, level)}%
          </span>
        )}
        {status === 'done' && !message && (
          <span className="text-xs font-medium text-lime-300">Microphone is working.</span>
        )}
      </div>
      {message && (
        <p className={cx('mt-2 text-xs leading-relaxed', status === 'error' ? 'text-rose-300' : 'text-ink-muted')} role={status === 'error' ? 'alert' : 'status'}>
          {message}
        </p>
      )}
    </div>
  )
}
