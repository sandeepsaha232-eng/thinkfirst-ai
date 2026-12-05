'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Mic, MicOff, RotateCcw, Square, UploadCloud } from 'lucide-react'
import type { Locale } from '@/lib/tutor/tutor-copy'
import type { TranscriptionOverride } from '@/lib/tutor/transcription'

export type VoiceSignal = 'permission-requested' | 'mic-listening' | 'learner-speaking' | 'audio-stopped' | 'transcribing' | 'transcript-ready' | 'error'
type Phase = 'idle' | 'permission' | 'recording' | 'stopped' | 'cancelled' | 'transcribing' | 'ready' | 'error'
type TranscriptResult = {
  transcript: string
  detectedLanguage: string | null
  detectedLanguageCode: string | null
  mixedLanguage: boolean | null
}

const maxDuration = 75
const maxBytes = 2_500_000
const sampleRate = 16000
const bars = 32
const waveformPlaceholder = Array.from({ length: bars }, () => 0)
const overrideOptions: { value: TranscriptionOverride; label: string }[] = [
  { value: 'auto', label: 'Automatic detection' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'bn', label: 'Bengali' },
  { value: 'hinglish', label: 'Hinglish' },
]

function languageForTutor(result: TranscriptResult | undefined, override: TranscriptionOverride, fallback: Locale): Locale {
  if (override === 'hinglish') return 'hinglish'
  if (override !== 'auto') return override
  const name = result?.detectedLanguage?.toLowerCase() ?? ''
  const code = result?.detectedLanguageCode?.toLowerCase() ?? ''
  if (code.startsWith('bn') || /bengali|bangla/u.test(name)) return 'bn'
  if ((code.startsWith('hi') || /\bhindi\b/u.test(name))
    && (result?.mixedLanguage || /hinglish|hindi.*english|english.*hindi/u.test(name))) return 'hinglish'
  if (code.startsWith('hi') || /\bhindi\b/u.test(name)) return 'hi'
  if (code.startsWith('en') || /\benglish\b/u.test(name)) return 'en'
  return fallback
}

function encodeWav(buffer: AudioBuffer) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index))
  const ratio = buffer.sampleRate / sampleRate
  const length = Math.floor(buffer.length / ratio)
  const bytes = new ArrayBuffer(44 + length * 2)
  const view = new DataView(bytes)
  const write = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index++) view.setUint8(offset + index, value.charCodeAt(index))
  }
  write(0, 'RIFF')
  view.setUint32(4, bytes.byteLength - 8, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, length * 2, true)
  for (let index = 0; index < length; index++) {
    const position = Math.floor(index * ratio)
    const sample = channels.reduce((sum, channel) => sum + channel[position], 0) / channels.length
    view.setInt16(44 + index * 2, Math.max(-1, Math.min(1, sample)) * (sample < 0 ? 0x8000 : 0x7fff), true)
  }
  return new Blob([bytes], { type: 'audio/wav' })
}

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function VoiceAnswer({
  disabled, sessionId, fallbackLocale, onTranscript, onLanguageChange, onActivity,
}: {
  disabled: boolean
  sessionId?: string
  fallbackLocale: Locale
  onTranscript: (transcript: string) => boolean
  onLanguageChange: (locale: Locale) => void
  onActivity: (signal: VoiceSignal | null, amplitude: number) => void
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState('')
  const [duration, setDuration] = useState(0)
  const [waveform, setWaveform] = useState(waveformPlaceholder)
  const [amplitude, setAmplitude] = useState(0)
  const [result, setResult] = useState<TranscriptResult>()
  const [override, setOverride] = useState<TranscriptionOverride>('auto')
  const [sourceOverride, setSourceOverride] = useState<TranscriptionOverride>('auto')
  const [audioUrl, setAudioUrl] = useState<string>()
  const [recordingBlob, setRecordingBlob] = useState<Blob>()
  const recorder = useRef<MediaRecorder | undefined>(undefined)
  const stream = useRef<MediaStream | undefined>(undefined)
  const context = useRef<AudioContext | undefined>(undefined)
  const animation = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const startedAt = useRef(0)
  const maxAmplitude = useRef(0)
  const chunks = useRef<Blob[]>([])
  const discard = useRef(false)
  const mounted = useRef(true)
  const transcriptionRequest = useRef<AbortController | undefined>(undefined)
  const onLanguageChangeRef = useRef(onLanguageChange)
  const onActivityRef = useRef(onActivity)
  onLanguageChangeRef.current = onLanguageChange
  onActivityRef.current = onActivity

  function releaseCapture() {
    cancelAnimationFrame(animation.current)
    if (timer.current !== undefined) window.clearInterval(timer.current)
    stream.current?.getTracks().forEach(track => track.stop())
    stream.current = undefined
    const audioContext = context.current
    context.current = undefined
    if (audioContext && audioContext.state !== 'closed') void audioContext.close()
    recorder.current = undefined
    if (mounted.current) {
      setAmplitude(0)
      setWaveform(waveformPlaceholder)
    }
  }

  function clearAudioPreview() {
    setAudioUrl(url => {
      if (url) URL.revokeObjectURL(url)
      return undefined
    })
  }

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      discard.current = true
      transcriptionRequest.current?.abort()
      const active = recorder.current
      if (active && active.state !== 'inactive') active.stop()
      releaseCapture()
    }
  }, [])
  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl)
  }, [audioUrl])

  useEffect(() => {
    onLanguageChangeRef.current(languageForTutor(result, override, fallbackLocale))
  }, [fallbackLocale, override, result])

  useEffect(() => {
    const signal: VoiceSignal | null = phase === 'permission' ? 'permission-requested'
      : phase === 'recording' ? amplitude > .03 ? 'learner-speaking' : 'mic-listening'
        : phase === 'stopped' ? 'audio-stopped'
          : phase === 'cancelled' ? 'audio-stopped'
          : phase === 'transcribing' ? 'transcribing'
            : phase === 'ready' ? 'transcript-ready'
              : phase === 'error' ? 'error' : null
    onActivityRef.current(signal, phase === 'recording' ? amplitude : 0)
  }, [amplitude, phase])

  useEffect(() => {
    if (phase !== 'recording') return
    const stopWhenHidden = () => {
      if (document.hidden) stopRecording()
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    return () => document.removeEventListener('visibilitychange', stopWhenHidden)
  }, [phase])

  function sampleMicrophone(analyser: AnalyserNode) {
    const timeData = new Float32Array(analyser.fftSize)
    const frequencyData = new Uint8Array(analyser.frequencyBinCount)
    let updatedAt = 0
    const sample = (now: number) => {
      analyser.getFloatTimeDomainData(timeData)
      analyser.getByteFrequencyData(frequencyData)
      let sum = 0
      for (const value of timeData) sum += value * value
      const rms = Math.sqrt(sum / timeData.length)
      maxAmplitude.current = Math.max(maxAmplitude.current, rms)
      if (now - updatedAt > 75) {
        const values = Array.from({ length: bars }, (_, index) => {
          const bin = Math.floor((index / bars) * frequencyData.length)
          return Math.min(1, frequencyData[bin] / 150)
        })
        setWaveform(values)
        setAmplitude(Math.min(1, rms * 8))
        updatedAt = now
      }
      animation.current = requestAnimationFrame(sample)
    }
    animation.current = requestAnimationFrame(sample)
  }

  async function transcribe(blob: Blob) {
    if (!sessionId) {
      setPhase('error')
      setMessage('Start a learning run before recording. You can still type your answer.')
      return
    }
    if (maxAmplitude.current < 0.008 || blob.size < 1000) {
      setPhase('error')
      setMessage('This recording sounds silent. Try again closer to the microphone, or type your answer.')
      return
    }
    try {
      const audioContext = new AudioContext()
      try {
        const decoded = await audioContext.decodeAudioData(await blob.arrayBuffer())
        if (!mounted.current) return
        const wav = encodeWav(decoded)
        if (wav.size > maxBytes) {
          setPhase('error')
          setMessage('That recording is too large to send. Record a shorter answer, or type your reasoning.')
          return
        }
        clearAudioPreview()
        const nextUrl = URL.createObjectURL(wav)
        setAudioUrl(nextUrl)
        setRecordingBlob(wav)
        const controller = new AbortController()
        transcriptionRequest.current = controller
        const timeout = window.setTimeout(() => controller.abort(), 22000)
        let response: Response
        try {
          response = await fetch('/api/session/transcribe', {
            method: 'POST',
            headers: {
              'Content-Type': 'audio/wav',
              'x-thinkfirst-session-id': sessionId,
              'x-thinkfirst-language': override,
              'x-thinkfirst-request-id': crypto.randomUUID(),
            },
            body: wav,
            cache: 'no-store',
            signal: controller.signal,
          })
        } finally {
          window.clearTimeout(timeout)
          if (transcriptionRequest.current === controller) transcriptionRequest.current = undefined
        }
        const body: unknown = await response.json().catch(() => null)
        if (!response.ok) {
          const detail = typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
            ? body.message : 'Transcription failed. Your learner turn is still available.'
          throw new Error(detail)
        }
        if (typeof body !== 'object' || body === null || !('transcript' in body)
          || typeof body.transcript !== 'string' || body.transcript.trim().length === 0
          || !('detectedLanguage' in body) || !(typeof body.detectedLanguage === 'string' || body.detectedLanguage === null)
          || !('detectedLanguageCode' in body) || !(typeof body.detectedLanguageCode === 'string' || body.detectedLanguageCode === null)
          || !('mixedLanguage' in body) || !(typeof body.mixedLanguage === 'boolean' || body.mixedLanguage === null)) {
          throw new Error('The transcription response could not be verified. Your learner turn is still available.')
        }
        const transcript = body as TranscriptResult
        if (!onTranscript(transcript.transcript)) {
          throw new Error('The transcript would exceed the 2,000-character answer limit. Shorten your draft or use the transcript as your answer.')
        }
        setResult(transcript)
        setSourceOverride(override)
        setPhase('ready')
        setMessage('')
      } finally {
        await audioContext.close()
      }
    } catch (error) {
      if (!mounted.current) return
      setPhase('error')
      setMessage(error instanceof DOMException && ['TimeoutError', 'AbortError'].includes(error.name)
        ? 'Transcription timed out. Your learner turn is still available; retry this recording or type your answer.'
        : error instanceof Error ? error.message
          : 'Transcription is unavailable. Your learner turn is still available; try again or type your answer.')
    }
  }

  async function startRecording() {
    if (disabled || phase === 'permission' || phase === 'recording' || phase === 'transcribing') return
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined' || typeof AudioContext === 'undefined') {
      setPhase('error')
      setMessage('Voice recording is not supported in this browser. Type your answer instead.')
      return
    }
    setPhase('permission')
    setResult(undefined)
    setRecordingBlob(undefined)
    setMessage('Your browser will ask for microphone permission. Audio is sent to Google Gemini for transcription; ThinkFirst does not store recordings.')
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      if (!mounted.current) {
        microphone.getTracks().forEach(track => track.stop())
        return
      }
      stream.current = microphone
      const audioContext = new AudioContext()
      context.current = audioContext
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 1024
      audioContext.createMediaStreamSource(microphone).connect(analyser)
      const types = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
      const mimeType = types.find(type => MediaRecorder.isTypeSupported(type))
      const nextRecorder = mimeType ? new MediaRecorder(microphone, { mimeType }) : new MediaRecorder(microphone)
      recorder.current = nextRecorder
      chunks.current = []
      maxAmplitude.current = 0
      discard.current = false
      nextRecorder.ondataavailable = event => {
        if (event.data.size) chunks.current.push(event.data)
      }
      nextRecorder.onstop = () => {
        const shouldDiscard = discard.current
        const recording = new Blob(chunks.current, { type: nextRecorder.mimeType })
        releaseCapture()
        if (shouldDiscard) {
          if (mounted.current) {
            setPhase('cancelled')
            setMessage('Recording cancelled. No audio was sent.')
          }
          return
        }
        setPhase('transcribing')
        setMessage('Preparing a private transcript. No learner turn is used until you submit it.')
        void transcribe(recording)
      }
      nextRecorder.onerror = () => {
        discard.current = true
        releaseCapture()
        if (!mounted.current) return
        setPhase('error')
        setMessage('The microphone recording stopped unexpectedly. Your draft is unchanged.')
      }
      nextRecorder.start(250)
      startedAt.current = Date.now()
      setDuration(0)
      setPhase('recording')
      setMessage('Listening now. Stop when you have explained your reasoning.')
      sampleMicrophone(analyser)
      timer.current = window.setInterval(() => {
        const seconds = Math.floor((Date.now() - startedAt.current) / 1000)
        setDuration(seconds)
        if (seconds >= maxDuration) stopRecording()
      }, 250)
    } catch (error) {
      if (!mounted.current) return
      releaseCapture()
      setPhase('error')
      setMessage(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Microphone permission was denied. Allow access in your browser settings, or type your answer.'
        : error instanceof DOMException && error.name === 'NotFoundError'
          ? 'No microphone is available. Connect one or type your answer.'
          : 'Microphone access is unavailable in this browser. Type your answer instead.')
    }
  }

  function stopRecording() {
    const active = recorder.current
    if (!active || active.state === 'inactive') return
    active.stop()
    stream.current?.getTracks().forEach(track => track.stop())
    if (timer.current !== undefined) window.clearInterval(timer.current)
    setPhase('stopped')
    setMessage('Audio stopped. Preparing your transcript. No learner turn is used.')
  }

  function cancelRecording() {
    discard.current = true
    const active = recorder.current
    if (active && active.state !== 'inactive') active.stop()
    releaseCapture()
    if (!active || active.state === 'inactive') {
      setPhase('cancelled')
      setMessage('Recording cancelled. No audio was sent.')
    }
  }

  const busy = phase === 'permission' || phase === 'recording' || phase === 'stopped' || phase === 'transcribing'
  const detected = result?.detectedLanguage
    ? `${result.detectedLanguage}${result.detectedLanguageCode ? ` · ${result.detectedLanguageCode}` : ''}`
    : 'Language uncertain'

  return <section aria-label="Voice answer" className="mt-4 rounded-2xl border border-[#8ebcff]/20 bg-[#101a2d] p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="font-semibold text-[#e2edff]">NOVA Voice Reasoning</p>
        <p className="mt-1 text-xs text-[#b8c8e1]">Speak naturally in English, Hindi, Bengali, Hinglish, or another supported language.</p>
      </div>
      <label className="text-xs text-[#c5d3e8]">
        Language override
        <select aria-label="Optional transcription language override" className="ml-2 rounded-lg border border-white/20 bg-[#0b1322] p-2 text-sm" disabled={busy || disabled} value={override} onChange={event => setOverride(event.target.value as TranscriptionOverride)}>
          {overrideOptions.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}
        </select>
      </label>
    </div>
    <p className="mt-3 text-xs leading-relaxed text-[#aebdd4]">Microphone access starts only when you choose Start recording. Audio is sent to Google Gemini using the configured server-side key; ThinkFirst does not store raw recordings. On Google’s free tier, submitted content may be used to improve Google products. <a className="underline underline-offset-2" href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Review Google’s terms</a> and avoid recording sensitive details.</p>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {phase !== 'recording' ? <motion.button
        type="button"
        aria-label={phase === 'ready' ? 'Record again' : 'Start voice recording'}
        disabled={disabled || busy}
        onClick={() => {
          clearAudioPreview()
          void startRecording()
        }}
        animate={phase === 'permission' ? { scale: [1, 1.04, 1] } : { scale: 1 }}
        transition={{ duration: .8, repeat: phase === 'permission' ? Infinity : 0 }}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#ffb57e]/45 bg-[#34261f] px-4 font-semibold text-[#ffd0aa] disabled:opacity-50"
      >
        {phase === 'ready' || phase === 'error' ? <RotateCcw size={17} /> : <Mic size={17} />}
        {phase === 'ready' ? 'Record again' : phase === 'error' ? 'Try recording again' : phase === 'permission' ? 'Waiting for permission…' : 'Start recording'}
      </motion.button> : <>
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ff9974] px-4 font-semibold text-[#17111a]" onClick={stopRecording}>
          <Square size={15} fill="currentColor" /> Stop recording
        </button>
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 px-3 text-sm text-[#e3eaf7]" onClick={cancelRecording}>
          <MicOff size={16} /> Cancel recording
        </button>
      </>}
      <span className="font-mono text-sm text-[#dae5f7]" aria-live="off">{formatDuration(duration)} / 1:15</span>
    </div>
    <div className="mt-4 flex h-12 items-center justify-center gap-1 overflow-hidden rounded-xl border border-white/10 bg-[#080e19] px-3" role="img" aria-label={phase === 'recording' ? 'Live microphone waveform' : 'Microphone waveform idle'}>
      {waveform.map((value, index) => <span
        key={index}
        aria-hidden="true"
        className="w-1 rounded-full bg-[#69c8ff] transition-[height,opacity] duration-75"
        style={{ height: `${Math.max(3, value * 32)}px`, opacity: phase === 'recording' ? Math.max(.25, value) : .22 }}
      />)}
    </div>
    <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-[#c5d3e8]">
      {phase === 'recording' ? `${amplitude > 0.03 ? 'You are speaking' : 'Listening for your voice'} · ${message}` : message}
    </p>
    {phase === 'transcribing' && <p className="flex items-center gap-2 text-sm text-[#a9cbff]"><UploadCloud size={15} /> Transcription in progress…</p>}
    {phase === 'stopped' && <p className="text-sm text-[#c5d3e8]">Audio stopped. Preparing a transcript…</p>}
    {audioUrl && <audio className="mt-3 w-full accent-[#ffad78]" controls preload="metadata" src={audioUrl} aria-label="Recorded audio preview" />}
    {phase === 'error' && recordingBlob && <button type="button" className="mt-3 rounded-lg border border-[#8ebcff]/35 px-3 py-2 text-sm text-[#c6e0ff] disabled:opacity-50" disabled={disabled || busy} onClick={() => {
      setPhase('transcribing')
      setMessage('Retrying transcription of the same recording. No learner turn is used.')
      void transcribe(recordingBlob)
    }}>Retry transcription</button>}
    {result && phase === 'ready' && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
      <span className="rounded-full border border-[#81baff]/30 bg-[#17283e] px-3 py-1 text-[#c6e0ff]">Detected: {detected}</span>
      {result.mixedLanguage === true && <span className="rounded-full border border-[#ffb57e]/30 bg-[#30231e] px-3 py-1 text-[#ffd0aa]">Mixed-language speech</span>}
      {result.mixedLanguage === null && <span className="text-[#c5d3e8]">Mixed-language detection uncertain</span>}
      {override !== sourceOverride && recordingBlob && <button type="button" className="rounded-lg border border-[#8ebcff]/35 px-3 py-1.5 text-[#c6e0ff] disabled:opacity-50" disabled={disabled || busy} onClick={() => {
        setPhase('transcribing')
        setMessage('Rechecking the same recording with your language hint. No learner turn is used.')
        void transcribe(recordingBlob)
      }}>Re-transcribe with override</button>}
      <span className="text-[#aebbd0]">Review and edit the transcript below before submitting.</span>
    </div>}
  </section>
}
