import { useCallback, useEffect, useRef, useState } from 'react'
import { voiceAPI } from '../services/api'

const VOICE_URI_KEY = 'mockai_voice_uri'
const VOICE_RATE_KEY = 'mockai_voice_rate'
const VOICE_MUTED_KEY = 'mockai_voice_muted'

export const MAX_RECORDING_MS = 120_000
// Leave room for a natural thinking pause mid-answer. Four seconds cut people
// off while they were still speaking, which read as "it stopped listening".
const SILENCE_STOP_MS = 7_000
const FALLBACK_INITIAL_SILENCE_MS = 20_000
const SPEECH_LEVEL = 5
const START_WATCHDOG_MS = 10_000
const NO_SPEECH_RETRIES = 2
const NO_SPEECH_RETRY_DELAY_MS = 350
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
      return 'Speech recognition could not reach the browser service. Try Chrome or Edge, or type your answer below.'
    case 'transcription':
      return 'We could not transcribe that recording. Check your connection, or type your answer below.'
    case 'empty':
      return 'We did not catch any speech. Try again, or type your answer below.'
    case 'insecure':
      return 'Microphone access needs HTTPS or localhost. Open MockAI on localhost or HTTPS, or type your answer below.'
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
  const [level, setLevel] = useState(0)
  const [error, setError] = useState('')
  const [serverFallback, setServerFallback] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [fallbackStatus, setFallbackStatus] = useState('')

  const callbacksRef = useRef({ onFinish, onFallback })
  callbacksRef.current = { onFinish, onFallback }

  const recRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef = useRef(null)
  const silenceRef = useRef(null)
  const maxRef = useRef(null)
  const forceRef = useRef(null)
  const retryRef = useRef(null)
  const startedAtRef = useRef(0)
  const finalRef = useRef('')
  const interimRef = useRef('')
  const activeRef = useRef(false)
  const startingRef = useRef(false)
  const manualRef = useRef(false)
  const retryingRef = useRef(false)
  const retryCountRef = useRef(0)
  const lastErrorRef = useRef('')
  const mountedRef = useRef(true)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const levelDataRef = useRef(null)
  const levelFrameRef = useRef(null)
  const levelTickRef = useRef(0)
  const levelRef = useRef(0)
  const mediaRecorderRef = useRef(null)
  const mediaChunksRef = useRef([])
  const mediaMimeRef = useRef('audio/webm')
  const serverFallbackRef = useRef(false)
  const fallbackBusyRef = useRef(false)
  // Incremented on every start/reset so a late server transcription cannot
  // resolve into the next question's answer box.
  const generationRef = useRef(0)
  const transcribeAbortRef = useRef(null)
  // Remember whether any voice energy was captured, and whether we already
  // tried the server for this take, so a failed browser transcript can be
  // rescued exactly once without uploading a silent microphone.
  const hadSpeechRef = useRef(false)
  const serverAttemptedRef = useRef(false)
  const startWatchRef = useRef(null)

  const clearTimers = useCallback(() => {
    window.clearInterval(timerRef.current)
    window.clearTimeout(silenceRef.current)
    window.clearTimeout(maxRef.current)
    window.clearTimeout(forceRef.current)
    window.clearTimeout(retryRef.current)
    window.clearTimeout(startWatchRef.current)
    timerRef.current = null
    silenceRef.current = null
    maxRef.current = null
    forceRef.current = null
    retryRef.current = null
    startWatchRef.current = null
  }, [])

  const stopLevel = useCallback(() => {
    window.cancelAnimationFrame(levelFrameRef.current)
    levelFrameRef.current = null
    analyserRef.current = null
    levelDataRef.current = null
    levelTickRef.current = 0
    if (audioContextRef.current) {
      try { audioContextRef.current.close?.() } catch { /* already closed */ }
      audioContextRef.current = null
    }
    setLevel(0)
  }, [])

  // Keep the microphone stream alive while recognition runs so the candidate can
  // see whether the browser is actually receiving audio. Without this meter a
  // silent input device and a speech-service problem look identical.
  const startLevel = useCallback((stream) => {
    stopLevel()
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext || !stream) return
    try {
      const context = new AudioContext()
      const source = context.createMediaStreamSource(stream)
      const analyser = context.createAnalyser()
      analyser.fftSize = 512
      source.connect(analyser)
      audioContextRef.current = context
      analyserRef.current = analyser
      levelDataRef.current = new Uint8Array(analyser.fftSize)
      if (context.resume) context.resume().catch(() => {})
      const tick = () => {
        const currentAnalyser = analyserRef.current
        const data = levelDataRef.current
        if (!currentAnalyser || !data) return
        currentAnalyser.getByteTimeDomainData(data)
        let sum = 0
        for (const sample of data) {
          const value = (sample - 128) / 128
          sum += value * value
        }
        const rms = Math.sqrt(sum / data.length)
        const next = Math.min(100, Math.round(rms * 320))
        levelRef.current = next
        if (next >= SPEECH_LEVEL) hadSpeechRef.current = true
        // Throttle state updates to ~10fps: the meter stays responsive without
        // re-rendering the whole interview at animation-frame speed.
        const now = Date.now()
        if (now - levelTickRef.current >= 100) {
          levelTickRef.current = now
          setLevel(next)
        }
        levelFrameRef.current = window.requestAnimationFrame(tick)
      }
      tick()
    } catch {
      // The level meter is optional; recognition still works without it.
    }
  }, [stopLevel])

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks?.().forEach((track) => {
        try { track.stop() } catch { /* already stopped */ }
      })
      streamRef.current = null
    }
  }, [])

  const startMediaRecorder = useCallback((stream) => {
    if (!stream || typeof window.MediaRecorder === 'undefined' || mediaRecorderRef.current) return false
    try {
      const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
      const mimeType = preferred.find(type => window.MediaRecorder.isTypeSupported?.(type))
      const recorder = new window.MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      mediaChunksRef.current = []
      mediaMimeRef.current = recorder.mimeType || mimeType || 'audio/webm'
      recorder.ondataavailable = (event) => {
        if (event.data?.size) mediaChunksRef.current.push(event.data)
      }
      recorder.start(1000)
      mediaRecorderRef.current = recorder
      return true
    } catch {
      return false
    }
  }, [])

  const discardMediaRecorder = useCallback(() => {
    const recorder = mediaRecorderRef.current
    mediaRecorderRef.current = null
    mediaChunksRef.current = []
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop() } catch { /* already stopped */ }
    }
  }, [])

  const finalize = useCallback((reason, transcriptOverride = '') => {
    if (!activeRef.current) return

    const durationSec = startedAtRef.current
      ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      : 0
    const heard = `${finalRef.current} ${interimRef.current}`.replace(/\s+/g, ' ').trim()
    const transcript = String(transcriptOverride || '').replace(/\s+/g, ' ').trim() || heard

    // The browser speech service sometimes drops a take even though the mic
    // heard the candidate (no-speech, a restart gap, or a dead service). When
    // the parallel recording contains speech, transcribe that instead of
    // throwing the answer away. Run this exactly once per take.
    const fatalMicError = ['denied', 'not-allowed', 'service-not-allowed', 'missing', 'audio-capture', 'insecure', 'unsupported']
      .includes(lastErrorRef.current)
    const canRescue = !transcript
      && !serverAttemptedRef.current
      && !serverFallbackRef.current
      && !fatalMicError
      && mediaChunksRef.current.length > 0
      && (hadSpeechRef.current || (reason === 'manual' && durationSec >= 2))
      && Boolean(finishServerFallbackRef.current)
    if (canRescue) {
      serverAttemptedRef.current = true
      finishServerFallbackRef.current(reason)
      return
    }

    activeRef.current = false
    startingRef.current = false
    retryingRef.current = false
    manualRef.current = false
    serverFallbackRef.current = false
    clearTimers()
    stopLevel()
    discardMediaRecorder()
    stopTracks()

    finalRef.current = transcript
    interimRef.current = ''
    setFinalText(transcript)
    setInterimText('')
    setRecording(false)
    setStarting(false)
    setTranscribing(false)
    setServerFallback(false)
    setFallbackStatus('')
    setElapsed(durationSec)
    recRef.current = null

    if (!transcript) {
      // Preserve the real reason. Previously every empty result was reported as
      // "we did not catch any speech", which hid no-speech and device problems.
      const code = lastErrorRef.current || (reason === 'no-speech' ? 'no-speech' : 'empty')
      setError(recognitionFallbackMessage(code))
      callbacksRef.current.onFallback?.(code, { transcript, durationSec })
      return
    }
    callbacksRef.current.onFinish?.({ transcript, durationSec, reason })
  }, [clearTimers, discardMediaRecorder, stopLevel, stopTracks])

  const finalizeRef = useRef(finalize)
  finalizeRef.current = finalize
  // Assigned after finishServerFallback is defined; finalize uses the ref to
  // avoid a circular dependency between the two callbacks.
  const finishServerFallbackRef = useRef(null)

  const abortTranscription = useCallback(() => {
    const controller = transcribeAbortRef.current
    transcribeAbortRef.current = null
    if (controller) {
      try { controller.abort() } catch { /* already aborted */ }
    }
  }, [])

  const finishServerFallback = useCallback(async (reason) => {
    if (!activeRef.current || fallbackBusyRef.current) return
    const generation = generationRef.current
    fallbackBusyRef.current = true
    serverAttemptedRef.current = true
    // Mark the take as server-owned so late onstart/onend/onresult events and
    // repeated Stop presses cannot tear down the in-flight transcription.
    serverFallbackRef.current = true
    clearTimers()
    setStarting(false)
    setRecording(false)
    setTranscribing(true)
    setFallbackStatus('Transcribing your recording on the server…')

    const durationSec = startedAtRef.current
      ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
      : 0
    const recorder = mediaRecorderRef.current
    let blob = null

    try {
      if (recorder) {
        blob = await new Promise((resolve) => {
          let settled = false
          const finish = () => {
            if (settled) return
            settled = true
            resolve(new Blob(mediaChunksRef.current, { type: mediaMimeRef.current || 'audio/webm' }))
          }
          recorder.onstop = finish
          if (recorder.state === 'inactive') finish()
          else {
            try { recorder.stop() } catch { finish() }
          }
          window.setTimeout(finish, 1500)
        })
      } else if (mediaChunksRef.current.length) {
        blob = new Blob(mediaChunksRef.current, { type: mediaMimeRef.current || 'audio/webm' })
      }

      if (!blob?.size) throw new Error('No audio was recorded.')
      // The take is complete. Release the microphone before the (possibly
      // slow) upload so the browser stops showing an active recording.
      discardMediaRecorder()
      stopLevel()
      stopTracks()
      const controller = new AbortController()
      transcribeAbortRef.current = controller
      const { data } = await voiceAPI.transcribe(blob, durationSec, { signal: controller.signal })
      transcribeAbortRef.current = null
      if (generation !== generationRef.current) return
      const transcript = String(data?.data?.transcript || '').trim()
      if (!transcript) {
        lastErrorRef.current = 'empty'
        finalizeRef.current(reason)
        return
      }
      finalizeRef.current(reason, transcript)
    } catch (transcriptionError) {
      if (generation !== generationRef.current) return
      console.warn('Server voice transcription failed:', transcriptionError?.message || transcriptionError)
      lastErrorRef.current = 'transcription'
      finalizeRef.current(reason)
    } finally {
      transcribeAbortRef.current = null
      if (generation === generationRef.current) {
        fallbackBusyRef.current = false
        setTranscribing(false)
        setFallbackStatus('')
      }
    }
  }, [clearTimers, discardMediaRecorder, stopLevel, stopTracks])

  finishServerFallbackRef.current = finishServerFallback

  const stop = useCallback((reason = 'manual') => {
    if (!activeRef.current) return
    manualRef.current = reason === 'manual'
    clearTimers()
    setRecording(false)
    if (serverFallbackRef.current) {
      // The browser speech service failed; the audio is already being captured
      // by MediaRecorder, so stop it and transcribe the recording server-side.
      finishServerFallback(reason)
      return
    }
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
  }, [clearTimers, finishServerFallback])

  const stopRef = useRef(stop)
  stopRef.current = stop

  const reset = useCallback(() => {
    // Invalidate any in-flight take or server transcription before clearing UI.
    generationRef.current += 1
    abortTranscription()
    window.clearTimeout(startWatchRef.current)
    hadSpeechRef.current = false
    serverAttemptedRef.current = false
    if (activeRef.current || startingRef.current || mediaRecorderRef.current) {
      activeRef.current = false
      startingRef.current = false
      retryingRef.current = false
      serverFallbackRef.current = false
      clearTimers()
      const recognition = recRef.current
      if (recognition) {
        try { recognition.abort() } catch { /* no-op */ }
      }
      recRef.current = null
      stopLevel()
      discardMediaRecorder()
      stopTracks()
    }
    finalRef.current = ''
    interimRef.current = ''
    serverFallbackRef.current = false
    fallbackBusyRef.current = false
    setFinalText('')
    setInterimText('')
    setElapsed(0)
    setError('')
    setServerFallback(false)
    setTranscribing(false)
    setFallbackStatus('')
  }, [abortTranscription, clearTimers, discardMediaRecorder, stopLevel, stopTracks])

  const start = useCallback(async () => {
    if (activeRef.current || startingRef.current) return false
    generationRef.current += 1
    const generation = generationRef.current

    const Recognition = getRecognitionCtor()
    if (!Recognition) {
      // Chrome only exposes speech recognition on secure origins (localhost or
      // HTTPS). Detecting this separately avoids blaming the user's microphone.
      const insecure = typeof window !== 'undefined' && window.isSecureContext === false
      const reason = insecure ? 'insecure' : 'unsupported'
      setError(recognitionFallbackMessage(reason))
      callbacksRef.current.onFallback?.(reason, {})
      return false
    }

    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      setError(recognitionFallbackMessage('insecure'))
      callbacksRef.current.onFallback?.('insecure', {})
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
    retryingRef.current = false
    retryCountRef.current = 0
    lastErrorRef.current = ''
    serverFallbackRef.current = false
    fallbackBusyRef.current = false
    hadSpeechRef.current = false
    serverAttemptedRef.current = false
    setServerFallback(false)
    setTranscribing(false)
    setFallbackStatus('')

    // Request microphone permission exactly when the user presses the button.
    // The stream stays alive while recognition runs: it powers the live level
    // meter and shows whether the browser is receiving any audio at all.
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        })
        streamRef.current = stream
        if (!mountedRef.current || generation !== generationRef.current) {
          stopTracks()
          return false
        }
        startLevel(stream)
        // Record in parallel so a failed browser speech service can be
        // recovered by transcribing the same take on the server.
        startMediaRecorder(stream)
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

    if (!mountedRef.current || generation !== generationRef.current) {
      stopLevel()
      discardMediaRecorder()
      stopTracks()
      return false
    }

    let recognition
    try {
      recognition = new Recognition()
    } catch {
      startingRef.current = false
      setStarting(false)
      setError(recognitionFallbackMessage('start'))
      callbacksRef.current.onFallback?.('start', {})
      stopLevel()
      discardMediaRecorder()
      stopTracks()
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

    // Prefer Chrome's on-device recogniser when its model is already installed:
    // it avoids the remote service entirely, so it is faster and works on
    // networks that block Google speech. Ignored everywhere it is unsupported.
    try {
      if (typeof Recognition.available === 'function') {
        const deviceStatus = await Promise.race([
          Recognition.available({ langs: [recognition.lang], processLocally: true }),
          new Promise(resolve => window.setTimeout(() => resolve('unavailable'), 2000)),
        ])
        if (deviceStatus === 'available') recognition.processLocally = true
      }
    } catch { /* on-device recognition is optional */ }

    if (!activeRef.current || generation !== generationRef.current || manualRef.current) {
      stopLevel()
      discardMediaRecorder()
      stopTracks()
      return false
    }

    const beginServerFallback = () => {
      if (serverFallbackRef.current) return true
      const recorder = mediaRecorderRef.current
      if (!recorder || recorder.state === 'inactive') return false
      serverFallbackRef.current = true
      retryingRef.current = false
      startingRef.current = false
      setStarting(false)
      setRecording(true)
      setServerFallback(true)
      setFallbackStatus(
        'The browser speech service is unreachable. Recording audio so MockInterviewAI can transcribe it on the server when you stop.',
      )
      setError('')
      window.clearTimeout(retryRef.current)
      // Aborting here is expected. The onerror/onend guards below ignore it
      // while fallback mode is active.
      try { recognition.abort() } catch { /* already stopped */ }

      window.clearTimeout(startWatchRef.current)
      window.clearInterval(timerRef.current)
      timerRef.current = window.setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000))
        if (serverFallbackRef.current && levelRef.current >= SPEECH_LEVEL) {
          window.clearTimeout(silenceRef.current)
          silenceRef.current = window.setTimeout(() => stopRef.current('silence'), SILENCE_STOP_MS)
        }
      }, 250)
      window.clearTimeout(maxRef.current)
      maxRef.current = window.setTimeout(() => stopRef.current('max'), MAX_RECORDING_MS)
      // Give the candidate time to start speaking before auto-stopping.
      window.clearTimeout(silenceRef.current)
      silenceRef.current = window.setTimeout(() => stopRef.current('silence'), FALLBACK_INITIAL_SILENCE_MS)
      return true
    }

    recognition.onstart = () => {
      if (!activeRef.current || serverFallbackRef.current) return
      startingRef.current = false
      retryingRef.current = false
      window.clearTimeout(startWatchRef.current)
      setStarting(false)
      setRecording(true)
      setError('')
      // A retry restarts the same recogniser, so replace the previous timers
      // instead of stacking duplicate intervals.
      window.clearInterval(timerRef.current)
      window.clearTimeout(maxRef.current)
      timerRef.current = window.setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000))
        if (serverFallbackRef.current && levelRef.current >= SPEECH_LEVEL) {
          window.clearTimeout(silenceRef.current)
          silenceRef.current = window.setTimeout(() => stopRef.current('silence'), SILENCE_STOP_MS)
        }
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
        // Speech arrived, so the silence retry budget starts over.
        hadSpeechRef.current = true
        retryCountRef.current = 0
        // A late result during server transcription is still useful if the
        // upload fails, but it must not schedule another auto-stop.
        if (!serverFallbackRef.current) {
          window.clearTimeout(silenceRef.current)
          silenceRef.current = window.setTimeout(() => stopRef.current('silence'), SILENCE_STOP_MS)
        }
      }
    }

    recognition.onerror = (event) => {
      if (!activeRef.current) return
      const code = event?.error || 'unknown'
      if (code === 'aborted') {
        if (serverFallbackRef.current) return
        // Aborting is an expected part of stopping; finalize without warning.
        window.setTimeout(() => finalizeRef.current('aborted'), 300)
        return
      }
      if (serverFallbackRef.current) return

      lastErrorRef.current = code
      if (code === 'network' && !manualRef.current && !serverFallbackRef.current) {
        const heardSomething = Boolean(`${finalRef.current} ${interimRef.current}`.trim())
        // Brave, privacy extensions, corporate networks and some regions block
        // the browser's remote speech service. Keep the microphone stream and
        // switch to server-side transcription instead of failing the answer.
        if (!heardSomething && beginServerFallback()) return
      }
      if (code === 'no-speech') {
        // Chrome ends recognition after a short silence. Retry the same
        // recogniser so the candidate is not punished for pausing before
        // speaking. Only surface the error once retries are exhausted.
        const heardSomething = Boolean(`${finalRef.current} ${interimRef.current}`.trim())
        if (!manualRef.current && !heardSomething && retryCountRef.current < NO_SPEECH_RETRIES) {
          retryingRef.current = true
          retryCountRef.current += 1
          setError('')
          // Guard against browsers that never fire onend after no-speech.
          window.clearTimeout(retryRef.current)
          retryRef.current = window.setTimeout(() => {
            if (!activeRef.current || !retryingRef.current) return
            retryingRef.current = false
            finalizeRef.current('no-speech')
          }, 1500)
          return
        }
        setError(recognitionFallbackMessage('no-speech'))
        // onend normally follows, but guard against browsers that stay open.
        window.setTimeout(() => finalizeRef.current('no-speech'), 400)
        return
      }
      setError(recognitionFallbackMessage(code))
      callbacksRef.current.onFallback?.(code, {})
      // Some browsers do not fire onend after a hard error.
      window.setTimeout(() => finalizeRef.current('error'), 150)
    }

    recognition.onend = () => {
      if (serverFallbackRef.current) return
      if (activeRef.current && retryingRef.current && !manualRef.current) {
        // The no-speech error ended this run; restart after a short pause and
        // keep the microphone stream (and its level meter) open.
        retryingRef.current = false
        window.clearTimeout(retryRef.current)
        retryRef.current = window.setTimeout(() => {
          if (!activeRef.current) return
          try {
            recognition.start()
          } catch {
            finalizeRef.current('error')
          }
        }, NO_SPEECH_RETRY_DELAY_MS)
        return
      }
      finalizeRef.current(manualRef.current ? 'manual' : 'end')
    }

    try {
      startedAtRef.current = Date.now()
      recognition.start()
      // If the browser accepts the call but never reports that it started, do
      // not leave the mic looking stuck: switch to the server recorder.
      window.clearTimeout(startWatchRef.current)
      startWatchRef.current = window.setTimeout(() => {
        if (!activeRef.current || !startingRef.current || serverFallbackRef.current) return
        if (beginServerFallback()) return
        lastErrorRef.current = 'start'
        setError(recognitionFallbackMessage('start'))
        callbacksRef.current.onFallback?.('start', {})
        finalizeRef.current('start')
      }, START_WATCHDOG_MS)
    } catch {
      activeRef.current = false
      startingRef.current = false
      setStarting(false)
      setError(recognitionFallbackMessage('start'))
      callbacksRef.current.onFallback?.('start', {})
      recRef.current = null
      stopLevel()
      discardMediaRecorder()
      stopTracks()
      return false
    }

    return true
  }, [discardMediaRecorder, startLevel, startMediaRecorder, stopLevel, stopTracks])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      generationRef.current += 1
      abortTranscription()
      activeRef.current = false
      startingRef.current = false
      clearTimers()
      const recognition = recRef.current
      if (recognition) {
        try { recognition.abort() } catch { /* no-op */ }
      }
      recRef.current = null
      stopLevel()
      discardMediaRecorder()
      stopTracks()
    }
  }, [abortTranscription, clearTimers, discardMediaRecorder, stopLevel, stopTracks])

  return {
    supported,
    recording,
    starting,
    transcribing,
    serverFallback,
    fallbackStatus,
    elapsed,
    finalText,
    interimText,
    level,
    error,
    start,
    stop,
    reset,
  }
}
