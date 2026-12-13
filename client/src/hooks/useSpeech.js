import { useCallback, useEffect, useRef, useState } from 'react'

const VOICE_URI_KEY = 'mockai_voice_uri'
const VOICE_RATE_KEY = 'mockai_voice_rate'
const VOICE_MUTED_KEY = 'mockai_voice_muted'

export const MAX_RECORDING_MS = 120_000
const SILENCE_STOP_MS = 4_000
const MIN_VOICE_RATE = 0.6
const MAX_VOICE_RATE = 1.5

export const getRecognitionCtor = () => {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export const isSpeechRecognitionSupported = () => Boolean(getRecognitionCtor())

export const isSpeechSynthesisSupported = () => (
  typeof window !== 'undefined'
  && 'speechSynthesis' in window
  && 'SpeechSynthesisUtterance' in window
)

export function recognitionFallbackMessage(code) {
  switch (code) {
    case 'denied':
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Allow microphone access in your browser settings, or type your answer below.'
    case 'missing':
    case 'audio-capture':
      return 'No microphone was available. Check that one is connected, or type your answer below.'
    case 'unsupported':
    case 'language-not-supported':
      return 'This browser does not support speech recognition. You can still read questions aloud and type your answers.'
    case 'no-speech':
      return 'We did not hear anything. Try again, or type your answer below.'
    case 'network':
      return 'Speech recognition could not reach the browser service. Check your connection, or type your answer below.'
    case 'empty':
      return 'We did not catch any speech. Try again, or type your answer below.'
    case 'start':
      return 'Speech recognition could not start. Check your microphone, or type your answer below.'
    default:
      return 'Speech recognition stopped unexpectedly. You can try again, or type your answer below.'
  }
}

const readStored = (key, fallback) => {
  try {
    const value = window.localStorage.getItem(key)
    return value ?? fallback
  } catch {
    return fallback
  }
}

const writeStored = (key, value) => {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Private mode/storage disabled: the preference simply does not persist.
  }
}

const clampRate = (value) => {
  const number = Number(value)
  if (!Number.isFinite(number)) return 1
  return Math.min(MAX_VOICE_RATE, Math.max(MIN_VOICE_RATE, number))
}

export function useSpeechSynthesis() {
  const supported = isSpeechSynthesisSupported()
  const [voices, setVoices] = useState([])
  const [voiceURI, setVoiceURIState] = useState(() => readStored(VOICE_URI_KEY, ''))
  const [rate, setRateState] = useState(() => clampRate(readStored(VOICE_RATE_KEY, '1')))
  const [muted, setMutedState] = useState(() => readStored(VOICE_MUTED_KEY, '0') === '1')
  const [speaking, setSpeaking] = useState(false)

  const optionsRef = useRef({ voiceURI, rate, muted, voices })
  optionsRef.current = { voiceURI, rate, muted, voices }

  useEffect(() => {
    if (!supported) return undefined
    const load = () => setVoices(window.speechSynthesis.getVoices() || [])
    load()
    window.speechSynthesis.addEventListener?.('voiceschanged', load)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', load)
      window.speechSynthesis.cancel()
    }
  }, [supported])

  const setVoiceURI = useCallback((value) => {
    setVoiceURIState(value)
    writeStored(VOICE_URI_KEY, value)
  }, [])

  const setRate = useCallback((value) => {
    const next = clampRate(value)
    setRateState(next)
    writeStored(VOICE_RATE_KEY, String(next))
  }, [])

  const cancel = useCallback(() => {
    if (supported) {
      try { window.speechSynthesis.cancel() } catch { /* no-op */ }
    }
    setSpeaking(false)
  }, [supported])

  const setMuted = useCallback((value) => {
    const next = Boolean(value)
    setMutedState(next)
    writeStored(VOICE_MUTED_KEY, next ? '1' : '0')
    if (next) cancel()
  }, [cancel])

  const speak = useCallback((text, { force = false } = {}) => {
    if (!supported) return false
    const { voiceURI: uri, rate: speed, muted: isMuted, voices: list } = optionsRef.current
    const content = String(text || '').trim()
    if ((isMuted && !force) || !content) return false

    try {
      window.speechSynthesis.cancel()
      const utterance = new window.SpeechSynthesisUtterance(content.slice(0, 4000))
      const voice = list.find(item => item.voiceURI === uri)
        || list.find(item => String(item.lang || '').toLowerCase().startsWith('en'))
        || list[0]
      if (voice) {
        utterance.voice = voice
        utterance.lang = voice.lang
      }
      utterance.rate = speed
      utterance.pitch = 1
      utterance.onstart = () => setSpeaking(true)
      utterance.onend = () => setSpeaking(false)
      utterance.onerror = () => setSpeaking(false)
      window.speechSynthesis.speak(utterance)
      return true
    } catch {
      setSpeaking(false)
      return false
    }
  }, [supported])

  return {
    supported,
    voices,
    voiceURI,
    setVoiceURI,
    rate,
    setRate,
    muted,
    setMuted,
    speaking,
    speak,
    cancel,
  }
}

export function useSpeechRecognition({ onFinish, onFallback } = {}) {
  const supported = Boolean(getRecognitionCtor())
  const [recording, setRecording] = useState(false)
  const [starting, setStarting] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [finalText, setFinalText] = useState('')
  const [interimText, setInterimText] = useState('')
  const [error, setError] = useState('')

  const callbacksRef = useRef({ onFinish, onFallback })
  callbacksRef.current = { onFinish, onFallback }

  const recRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef = useRef(null)
  const silenceRef = useRef(null)
  const maxRef = useRef(null)
  const forceRef = useRef(null)
  const startedAtRef = useRef(0)
  const finalRef = useRef('')
  const interimRef = useRef('')
  const activeRef = useRef(false)
  const startingRef = useRef(false)
  const manualRef = useRef(false)
  const mountedRef = useRef(true)

  const clearTimers = useCallback(() => {
    window.clearInterval(timerRef.current)
    window.clearTimeout(silenceRef.current)
    window.clearTimeout(maxRef.current)
    window.clearTimeout(forceRef.current)
    timerRef.current = null
    silenceRef.current = null
    maxRef.current = null
    forceRef.current = null
  }, [])

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks?.().forEach((track) => {
        try { track.stop() } catch { /* already stopped */ }
      })
      streamRef.current = null
    }
  }, [])

  const finalize = useCallback((reason) => {
    if (!activeRef.current) return
    activeRef.current = false
    startingRef.current = false
    clearTimers()
    stopTracks()

    const durationSec = startedAtRef.current
      ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      : 0
    const transcript = `${finalRef.current} ${interimRef.current}`.replace(/\s+/g, ' ').trim()
    finalRef.current = transcript
    interimRef.current = ''
    setFinalText(transcript)
    setInterimText('')
    setRecording(false)
    setStarting(false)
    setElapsed(durationSec)
    recRef.current = null

    if (!transcript) {
      setError(recognitionFallbackMessage('empty'))
      callbacksRef.current.onFallback?.('empty', { transcript, durationSec })
      return
    }
    callbacksRef.current.onFinish?.({ transcript, durationSec, reason })
  }, [clearTimers, stopTracks])

  const finalizeRef = useRef(finalize)
  finalizeRef.current = finalize

  const stop = useCallback((reason = 'manual') => {
    if (!activeRef.current) return
    manualRef.current = reason === 'manual'
    clearTimers()
    setRecording(false)
    const recognition = recRef.current
    if (!recognition) {
      finalizeRef.current(reason)
      return
    }
    try { recognition.stop() } catch { /* no-op */ }
    window.clearTimeout(forceRef.current)
    forceRef.current = window.setTimeout(() => {
      try { recognition.abort() } catch { /* no-op */ }
      finalizeRef.current(reason)
    }, 1200)
  }, [clearTimers])

  const stopRef = useRef(stop)
  stopRef.current = stop

  const reset = useCallback(() => {
    finalRef.current = ''
    interimRef.current = ''
    setFinalText('')
    setInterimText('')
    setElapsed(0)
    setError('')
  }, [])

  const start = useCallback(async () => {
    if (activeRef.current || startingRef.current) return false

    const Recognition = getRecognitionCtor()
    if (!Recognition) {
      const message = recognitionFallbackMessage('unsupported')
      setError(message)
      callbacksRef.current.onFallback?.('unsupported', {})
      return false
    }

    startingRef.current = true
    setStarting(true)
    setError('')
    finalRef.current = ''
    interimRef.current = ''
    setFinalText('')
    setInterimText('')
    setElapsed(0)
    manualRef.current = false

    // Request microphone permission exactly when the user presses the button.
    // The stream is released immediately; SpeechRecognition owns its own audio.
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        })
        streamRef.current = stream
        stream.getTracks?.().forEach((track) => track.stop())
        streamRef.current = null
      }
    } catch (micError) {
      startingRef.current = false
      setStarting(false)
      const reason = ['NotAllowedError', 'SecurityError'].includes(micError?.name)
        ? 'denied'
        : ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError'].includes(micError?.name)
          ? 'missing'
          : 'audio-capture'
      setError(recognitionFallbackMessage(reason))
      callbacksRef.current.onFallback?.(reason, {})
      return false
    }

    if (!mountedRef.current) return false

    let recognition
    try {
      recognition = new Recognition()
    } catch {
      startingRef.current = false
      setStarting(false)
      setError(recognitionFallbackMessage('start'))
      callbacksRef.current.onFallback?.('start', {})
      return false
    }

    recRef.current = recognition
    activeRef.current = true
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.lang = String(navigator.language || '').toLowerCase().startsWith('en')
      ? navigator.language
      : 'en-US'

    recognition.onstart = () => {
      if (!activeRef.current) return
      startingRef.current = false
      setStarting(false)
      setRecording(true)
      timerRef.current = window.setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000))
      }, 250)
      maxRef.current = window.setTimeout(() => stopRef.current('max'), MAX_RECORDING_MS)
    }

    recognition.onresult = (event) => {
      if (!activeRef.current) return
      let interim = ''
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        const text = result?.[0]?.transcript || ''
        if (result.isFinal) {
          finalRef.current = `${finalRef.current} ${text}`.replace(/\s+/g, ' ').trim()
        } else {
          interim += ` ${text}`
        }
      }
      interimRef.current = interim.replace(/\s+/g, ' ').trim()
      setFinalText(finalRef.current)
      setInterimText(interimRef.current)

      if (`${finalRef.current} ${interimRef.current}`.trim()) {
        window.clearTimeout(silenceRef.current)
        silenceRef.current = window.setTimeout(() => stopRef.current('silence'), SILENCE_STOP_MS)
      }
    }

    recognition.onerror = (event) => {
      if (!activeRef.current) return
      const code = event?.error || 'unknown'
      if (code === 'aborted') {
        // Aborting is an expected part of stopping; finalize without warning.
        window.setTimeout(() => finalizeRef.current('aborted'), 300)
        return
      }

      setError(recognitionFallbackMessage(code))
      if (code === 'no-speech') {
        // onend normally follows, but guard against browsers that stay open.
        window.setTimeout(() => finalizeRef.current('no-speech'), 400)
        return
      }
      callbacksRef.current.onFallback?.(code, {})
      // Some browsers do not fire onend after a hard error.
      window.setTimeout(() => finalizeRef.current('error'), 150)
    }

    recognition.onend = () => {
      finalizeRef.current(manualRef.current ? 'manual' : 'end')
    }

    try {
      startedAtRef.current = Date.now()
      recognition.start()
    } catch {
      activeRef.current = false
      startingRef.current = false
      setStarting(false)
      setError(recognitionFallbackMessage('start'))
      callbacksRef.current.onFallback?.('start', {})
      recRef.current = null
      return false
    }

    return true
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      activeRef.current = false
      startingRef.current = false
      clearTimers()
      const recognition = recRef.current
      if (recognition) {
        try { recognition.abort() } catch { /* no-op */ }
      }
      recRef.current = null
      stopTracks()
    }
  }, [clearTimers, stopTracks])

  return {
    supported,
    recording,
    starting,
    elapsed,
    finalText,
    interimText,
    error,
    start,
    stop,
    reset,
  }
}
