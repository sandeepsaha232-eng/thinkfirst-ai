'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowLeft, ArrowRight, Braces, Compass, Crosshair, Eye, Layers3, Lightbulb, Menu, Mic, Pause, Play, RotateCcw, Sparkles, Telescope, Volume2 } from 'lucide-react'
import ProductHome, { destinations, startButton } from './product-home'
import Nova, { OrbitMark, type NovaState } from './nova'
import { diagnosticConcepts, findProblem, officialProblem, type ProblemId } from '@/lib/tutor/problems'
import type { Locale } from '@/lib/tutor/tutor-copy'
import AITextLoading from '@/components/kokonutui/ai-text-loading'
import { LiquidGlassCard } from '@/components/kokonutui/liquid-glass-card'
import { Button } from '@/components/ui/button'
import Atmosphere from './atmosphere'
import TraceBuilder from './trace-builder'
import { post, SessionError, type Pointers, type Session, type Step } from './session'
import VoiceAnswer, { type VoiceSignal } from './voice-answer'
import NovaGreeting, { novaGreetings } from './nova-greeting'

const glass = 'rounded-3xl border border-white/10 bg-[linear-gradient(145deg,#171e31f5,#0d1322f5)] shadow-[0_18px_60px_#0005]'
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/15 px-3.5 text-sm font-medium text-[#e1e7f2] transition hover:bg-white/10 disabled:cursor-not-allowed disabled:text-[#a4adbf] disabled:hover:bg-transparent'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ffaa73] px-4 text-sm font-semibold text-[#19100c] shadow-[0_5px_24px_#ff98592e] transition hover:bg-[#ffc095] disabled:cursor-not-allowed disabled:bg-[#d4a689] disabled:shadow-none'
const muted = 'text-sm leading-relaxed text-[#aeb8cc]'

function Card({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return <section className={`${glass} p-5 sm:p-6`}>
    <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold">{icon}{title}</h2>
    {children}
  </section>
}

function MotionControl({ reduced, off, paused, locked, interactive, motionReady, onToggle }: {
  reduced: boolean | null
  off: boolean
  paused: boolean
  locked: boolean
  interactive: boolean
  motionReady: boolean
  onToggle: () => void
}) {
  const status = reduced ? 'Reduced motion is on' : locked ? 'Motion temporarily paused' : off ? 'Resume motion' : 'Pause motion'
  return <button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#9bc5ff]/25 bg-[linear-gradient(145deg,#172744,#0b1221)] px-3 text-[#d9e7fa] shadow-[0_6px_24px_#0005] transition hover:border-[#b6d3ff]/55 hover:bg-[#1b2d4b] disabled:cursor-not-allowed disabled:opacity-75 motion-reduce:transition-none" disabled={!interactive || !motionReady || reduced !== false || locked} aria-label={status} aria-pressed={off} onClick={onToggle}>
    <span className={`grid size-7 place-items-center rounded-full ${off ? 'bg-[#23344f] text-[#a8cfff]' : 'bg-[#ffb47c] text-[#24170f]'}`}>{off ? <Play size={14} fill="currentColor" aria-hidden="true"/> : <Pause size={14} fill="currentColor" aria-hidden="true"/>}</span>
    <span className="hidden text-xs font-semibold sm:inline">{reduced ? 'Reduced' : off ? 'Paused' : 'Motion on'}</span>
  </button>
}

function ArrayView({ pointers, values }: { pointers?: Pointers; values: readonly number[] }) {
  const markers = pointers ? [['Low', pointers.low, 'text-[#8ebcff]'], ['Mid', pointers.mid, 'text-[#ffac7a]'], ['High', pointers.high, 'text-[#b6c7f4]']] as const : []
  if (values.length === 0) return <p className={muted}>The array is empty.</p>
  return <ol aria-label={pointers ? 'Sorted array with search pointers' : 'Sorted practice array'} className="flex flex-wrap gap-1.5 sm:gap-2">
    {values.map((value, i) => <li key={value} className="min-w-8 flex-1 basis-8 text-center sm:basis-10">
      <div className={`flex h-10 items-center justify-center rounded-lg border font-mono text-sm font-medium shadow-inner sm:h-14 sm:rounded-xl sm:text-lg ${i === pointers?.mid ? 'border-[#f79458]/70 bg-[#3a241e] text-[#ffba91]' : pointers && (i < pointers.low || i > pointers.high) ? 'border-white/10 bg-[#111a2b] text-[#9bacca] opacity-60' : 'border-[#8ebcff]/20 bg-[linear-gradient(145deg,#232d48,#121a2e)] text-[#eef3ff]'}`}>{value}</div>
      <div className="mt-1 font-mono text-xs text-[#aeb8cc]" aria-label={`Index ${i}`}>{i}</div>
      <div className="mt-1 grid justify-items-center">
        {markers.filter(([, index]) => i === index).map(([label, , color]) => <span key={label} className={`text-xs font-semibold ${color}`}><ArrowDown aria-hidden="true" className="mx-auto size-3" />{label}</span>)}
      </div>
    </li>)}
  </ol>
}

function Replay({ steps, values, conclusion, onPlay }: {
  steps: Step[]; values: readonly number[]; conclusion?: string; onPlay: (isPlaying: boolean) => void
}) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const current = steps[index]
  useEffect(() => { onPlay(playing); return () => onPlay(false) }, [playing, onPlay])
  useEffect(() => {
    if (!playing || index >= steps.length) return
    const tick = window.setTimeout(() => {
      if (index >= steps.length - 1) setPlaying(false)
      else setIndex(index + 1)
    }, 1800 / speed)
    return () => window.clearTimeout(tick)
  }, [index, playing, speed, steps.length])
  function seek(to: number) { setPlaying(false); setIndex(to) }
  return <Card title="Solution replay" icon={<Layers3 size={18} className="text-[#8ebcff]" />}>
    <ArrayView pointers={current} values={values}/>
    {current && <p className={muted + ' my-4'} aria-live="polite">Step {index + 1} of {steps.length}. {current.explanation}</p>}
    {conclusion && <p className="my-4 font-semibold text-[#ffc396]">{conclusion}</p>}
    {!!steps.length && <>
      <div className="flex flex-wrap items-center gap-2">
        <button className={secondary} disabled={!index} onClick={() => seek(index - 1)}><ArrowLeft size={16} /> Previous</button>
        <button className={secondary} disabled={index === steps.length - 1} onClick={() => seek(index + 1)}>Next <ArrowRight size={16} /></button>
        <button className={secondary} onClick={() => { if (!playing && index === steps.length - 1) setIndex(0); setPlaying(!playing) }}>{playing ? 'Pause' : 'Play'}</button>
        <button className={secondary} onClick={() => seek(0)}><RotateCcw size={16} /> Restart</button>
        <label className={muted}>Playback speed <select className="ml-1 rounded border border-white/20 bg-[#121b2e] p-2" value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value=".5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></label>
      </div>
      <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="mb-2 text-left font-semibold">Worked solution</caption>
        <thead><tr>{['Low', 'High', 'Mid', 'Value', 'Decision'].map(label => <th scope="col" key={label} className="p-2">{label}</th>)}</tr></thead>
        <tbody>{steps.map((step, row) => <tr key={row} className={'border-t border-white/10 ' + (index === row ? 'bg-[#355782]/40' : '')}>
          <td className="p-2">{step.low}</td><td className="p-2">{step.high}</td><td className="p-2">{step.mid}</td><td className="p-2">{values[step.mid]}</td><td className="p-2">{step.explanation}</td>
        </tr>)}</tbody>
      </table></div>
    </>}
  </Card>
}

export default function ThinkFirst({ arena }: { arena: boolean }) {
  const reduced = useReducedMotion()
  const [interactive, setInteractive] = useState(false)
  const [motionReady, setMotionReady] = useState(false)
  const [workspace, setWorkspace] = useState(false)
  const [compactNav, setCompactNav] = useState(false)
  const [paused, setPaused] = useState(false)
  const [menu, setMenu] = useState(false)
  const [focus, setFocus] = useState(false)
  const [contrast, setContrast] = useState(false)
  const [visible, setVisible] = useState(true)
  const [typing, setTyping] = useState(false)
  const [replaying, setReplaying] = useState(false)
  const [problemId, setProblemId] = useState<ProblemId>('binary-search')
  const [locale, setLocale] = useState<Locale>('hinglish')
  const [voiceLocale, setVoiceLocale] = useState<Locale>('hinglish')
  const [inputMode, setInputMode] = useState<'type' | 'voice'>('type')
  const [voiceSignal, setVoiceSignal] = useState<VoiceSignal | null>(null)
  const [microphoneAmplitude, setMicrophoneAmplitude] = useState(0)
  const [conclusion, setConclusion] = useState<string>()
  const challenge = useRef<HTMLElement>(null)
  const [challengeVisible, setChallengeVisible] = useState(true)
  const [speaking, setSpeaking] = useState<string>()
  const [speechSupported, setSpeechSupported] = useState(false)
  const [speechNotice, setSpeechNotice] = useState('')
  const [speechVoices, setSpeechVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedVoice, setSelectedVoice] = useState('')
  const [speechRate, setSpeechRate] = useState(1)
  const [autoRead, setAutoRead] = useState(false)
  const [speechPaused, setSpeechPaused] = useState(false)
  const reasoningInput = useRef<HTMLTextAreaElement>(null)
  const reasoningScrollTimer = useRef<number | undefined>(undefined)
  const failed = useRef<{ endpoint: 'start' | 'message' | 'solution'; learnerMessage: string; selected: ProblemId; language: Locale } | null>(null)
  const navigationTarget = useRef<string | null>(null)
  const problem = findProblem(problemId) ?? officialProblem
  const [session, setSession] = useState<Session>()
  const [steps, setSteps] = useState<Step[]>()
  const [reasoning, setReasoning] = useState('')
  const insertedTrace = useRef('')
  const insertedTranscript = useRef('')
  const [pending, setPending] = useState<string>()
  const [error, setError] = useState<SessionError>()
  const request = useRef<AbortController | null>(null)
  const retry = useRef<{ signature: string; id: string } | null>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const focusHeading = useRef((node: HTMLHeadingElement | null) => node?.focus({ preventScroll: true })).current
  useEffect(() => () => {
    request.current?.abort()
    if (reasoningScrollTimer.current !== undefined) window.clearTimeout(reasoningScrollTimer.current)
  }, [])
  useEffect(() => {
    if (workspace || !navigationTarget.current) return
    const id = navigationTarget.current
    navigationTarget.current = null
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [workspace, reduced])
  useEffect(() => {
    let previous = window.scrollY
    const onScroll = () => {
      const current = window.scrollY
      if (Math.abs(current - previous) > 4) setCompactNav(current > previous && current > 72)
      if (current <= 24) setCompactNav(false)
      previous = current
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!workspace || !challenge.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => setChallengeVisible(entry.isIntersecting), { rootMargin: '-118px 0px 0px' })
    observer.observe(challenge.current)
    return () => observer.disconnect()
  }, [workspace])
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight
  }, [session])
  useEffect(() => {
    setInteractive(true)
    setMotionReady(true)
    const changed = () => setVisible(!document.hidden)
    const readVoices = () => setSpeechVoices(window.speechSynthesis.getVoices())
    changed()
    setSpeechSupported('speechSynthesis' in window)
    if ('speechSynthesis' in window) {
      readVoices()
      window.speechSynthesis.addEventListener('voiceschanged', readVoices)
    }
    document.addEventListener('visibilitychange', changed)
    return () => {
      document.removeEventListener('visibilitychange', changed)
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        window.speechSynthesis.removeEventListener('voiceschanged', readVoices)
      }
    }
  }, [])

  async function run(endpoint: 'start' | 'message' | 'solution', learnerMessage = reasoning, selected = problemId, language = locale) {
    if (request.current || (endpoint !== 'start' && !session)) return
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 27000)
    request.current = controller
    setError(undefined)
    failed.current = null
    setPending(endpoint === 'start' ? 'Starting your run…' : endpoint === 'solution' ? 'Opening the worked solution…' : 'Waiting for your tutor…')
    try {
      const body = endpoint === 'start' ? { problemId: selected, locale: language }
        : { sessionId: session?.sessionId, ...(endpoint === 'message' ? { action: 'answer', learnerMessage, locale: language } : {}) }
      const signature = JSON.stringify([endpoint, body])
      const id = retry.current?.signature === signature ? retry.current.id : crypto.randomUUID()
      retry.current = { id, signature }
      const result = await post(endpoint, { ...body, requestId: id }, controller.signal)
      if (endpoint !== 'start' && result.session.sessionId !== session?.sessionId) throw new SessionError('The response didn’t match your current run.')
      setSession(result.session)
      retry.current = null
      setSteps(result.steps)
      setConclusion(result.conclusion)
      setTyping(false)
      setVoiceSignal(null)
      setMicrophoneAmplitude(0)
      if (endpoint === 'start') {
        setProblemId(result.session.problemId ?? selected)
        setLocale(result.session.locale ?? language)
      }
      if (result.session.status === 'redirect') {
        setSteps(undefined)
        setError(new SessionError('This run can’t continue. Start a new run to return to the exercise.', 'redirect'))
      } else if (endpoint !== 'solution' && (endpoint === 'start' || learnerMessage === reasoning)) {
        setReasoning('')
        insertedTrace.current = ''
        insertedTranscript.current = ''
      }
      const authorisedTutorResponse = [...result.session.messages].reverse().find(message => message.role === 'tutor')
      if (autoRead && speechSupported && authorisedTutorResponse) {
        window.setTimeout(() => speak(authorisedTutorResponse.id, authorisedTutorResponse.text, result.session.locale), 0)
      }
    } catch (cause) {
      const issue = cause instanceof SessionError ? cause : new SessionError('Couldn’t reach the tutor. Please try again.', 'unavailable')
      if (issue.kind === 'redirect') { setSession(undefined); setSteps(undefined); retry.current = null }
      if (issue.kind !== 'redirect') failed.current = { endpoint, learnerMessage, selected, language }
      setError(issue)
    } finally {
      window.clearTimeout(timeout)
      request.current = null
      setPending(undefined)
    }
  }
  function start(selected: ProblemId, language = locale) {
    if (request.current) return
    if (selected !== 'binary-search' && !arena) return
    if (selected !== problemId || language !== locale) {
      setSession(undefined)
      setSteps(undefined)
      setConclusion(undefined)
      setReasoning('')
      insertedTrace.current = ''
      insertedTranscript.current = ''
    }
    if (speechSupported) window.speechSynthesis.cancel()
    setSpeaking(undefined)
    setSpeechNotice('')
    setProblemId(selected)
    setLocale(language)
    setVoiceLocale(language)
    setVoiceSignal(null)
    setMicrophoneAmplitude(0)
    setWorkspace(true)
    setMenu(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
    void run('start', '', selected, language)
  }

  function navigate(id: string) {
    setMenu(false)
    if (id === 'insights' && session?.assessment) {
      document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
      window.history.replaceState(null, '', `#${id}`)
      return
    }
    window.history.replaceState(null, '', `#${id}`)
    if (workspace) {
      navigationTarget.current = id
      setWorkspace(false)
      return
    }
    document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
  }

  function speak(id: string, words: string, responseLocale = session?.locale ?? locale) {
    if (!speechSupported) return
    const engine = window.speechSynthesis
    if (speaking === id && engine.paused) {
      engine.resume()
      setSpeechPaused(false)
      return
    }
    if (speaking === id && !engine.paused) {
      engine.pause()
      setSpeechPaused(true)
      return
    }
    engine.cancel()
    setSpeechPaused(false)
    const language = responseLocale
    const utterance = new SpeechSynthesisUtterance(words)
    utterance.lang = ({ en: 'en-US', hi: 'hi-IN', bn: 'bn-IN', hinglish: 'hi-IN' })[language]
    utterance.rate = speechRate
    const localePrefix = language === 'hinglish' ? 'hi' : language
    const voices = engine.getVoices()
    const voice = (selectedVoice
      ? voices.find(item => item.voiceURI === selectedVoice && item.lang.toLowerCase().startsWith(localePrefix))
      : undefined) ?? voices.find(item => item.lang.toLowerCase().startsWith(localePrefix))
    if (!voice && voices.length) { setSpeechNotice(`This browser has no installed ${language} voice. Choose a supported tutor voice or read the response.`); setSpeaking(undefined); return }
    if (!voice && language !== 'en') { setSpeechNotice(`This browser has no installed ${language} voice. Read the response on screen.`); setSpeaking(undefined); return }
    if (voice) utterance.voice = voice
    utterance.onend = () => {
      setSpeaking(current => current === id ? undefined : current)
      setSpeechPaused(false)
    }
    utterance.onerror = event => {
      setSpeaking(current => current === id ? undefined : current)
      setSpeechPaused(false)
      if (event.error !== 'canceled' && event.error !== 'interrupted') setSpeechNotice('The browser could not play this message.')
    }
    setSpeechNotice('')
    setSpeaking(id)
    engine.speak(utterance)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (session?.allowed.answer) void run('message', reasoning, problemId, inputMode === 'voice' ? voiceLocale : (session.locale ?? locale))
  }
  function focusReasoning() {
    setTyping(true)
    if (!window.matchMedia('(max-width: 767px)').matches) return
    if (reasoningScrollTimer.current !== undefined) window.clearTimeout(reasoningScrollTimer.current)
    reasoningScrollTimer.current = window.setTimeout(() => {
      reasoningInput.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      reasoningScrollTimer.current = undefined
    }, 320)
  }
  function blurReasoning() {
    setTyping(false)
    if (reasoningScrollTimer.current !== undefined) window.clearTimeout(reasoningScrollTimer.current)
    reasoningScrollTimer.current = undefined
  }
  function submitShortcut() {
    if (session?.allowed.answer) void run('message', reasoning, problemId, inputMode === 'voice' ? voiceLocale : (session.locale ?? locale))
  }
  function insertTranscript(transcriptText: string) {
    const previous = insertedTranscript.current
    const remaining = previous && reasoning.endsWith(previous) ? reasoning.slice(0, -previous.length).trimEnd() : reasoning
    const next = [remaining.trimEnd(), transcriptText].filter(Boolean).join('\n\n')
    if (next.length > 2000) return false
    insertedTranscript.current = transcriptText
    setReasoning(next)
    return true
  }
  function addTrace(trace: string) {
    const previous = insertedTrace.current
    const separator = '\n\n'
    const prose = previous && reasoning === previous ? '' : previous && reasoning.endsWith(separator + previous)
      ? reasoning.slice(0, -(separator.length + previous.length)) : reasoning
    const draft = [prose.trimEnd(), trace].filter(Boolean).join(separator)
    if (draft.length > 2000) return false
    insertedTrace.current = trace
    setReasoning(draft)
    return true
  }
  const motionOff = !motionReady || reduced !== false || paused || focus || !visible
  const novaState: NovaState = error ? 'offline' : pending ? 'evaluating' : speaking ? 'speaking' : voiceSignal
    ? ({ 'permission-requested': 'permission-requested', 'mic-listening': 'mic-listening', 'learner-speaking': 'learner-speaking', 'audio-stopped': 'audio-stopped', transcribing: 'transcribing', 'transcript-ready': 'transcript-ready', error: 'offline' } as const)[voiceSignal]
    : replaying ? 'solution' : typing ? 'listening' :
    ({ start: 'welcome', hint: 'hint', clarification: 'clarifying', redirect: 'encouraging', summary: 'celebrating', solution: 'complete' } as const)[session?.responseType ?? 'start']
  const live = session?.status === 'active'
  const ready = !pending && live
  const allowAnswer = !!(live && session?.allowed.answer)

  return <div data-motion={motionOff ? 'off' : 'on'} data-contrast={contrast ? 'high' : undefined} className="tf-product relative isolate min-h-dvh bg-[radial-gradient(ellipse_at_75%_10%,#1c284d,transparent_46%),radial-gradient(ellipse_at_4%_87%,#2e1b28,transparent_52%),linear-gradient(#080b14,#0c1121)] font-sans text-[#f1f4fa] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#8ebcff]">
    <Atmosphere active={!motionOff} quiet={workspace} />
    <header data-collapsed={compactNav || undefined} className={`sticky top-0 z-30 border-b border-white/10 backdrop-blur-xl transition-colors duration-300 ${compactNav ? 'bg-[#090e1b]/95 shadow-[0_8px_30px_#0005]' : 'bg-[#0b1020]/85'}`}>
      <div className={`mx-auto flex max-w-[1460px] items-center justify-between gap-3 px-4 transition-[min-height] duration-300 sm:px-7 ${compactNav ? 'min-h-[54px]' : 'min-h-[66px]'}`}>
        <a href="#home" aria-label="ThinkFirst AI home" onClick={event => { event.preventDefault(); navigate('home') }} className="flex shrink-0 items-center gap-2 font-semibold tracking-tight"><OrbitMark className={`text-[#86baff] transition-[width,height] duration-300 ${compactNav ? 'size-7' : 'size-9'}`}/> <span className={compactNav ? 'hidden sm:inline' : ''}>ThinkFirst <span className="text-[#ffb57e]">AI</span></span></a>
        <nav aria-label="Main navigation" className={`hidden items-center transition-[gap] duration-300 xl:flex ${compactNav ? 'gap-3' : 'gap-4'}`}>{destinations.map(([label,id]) => <a key={id} href={'#'+id} onClick={event => { event.preventDefault(); navigate(id) }} className="text-sm text-[#c2cfe4] hover:text-white">{label}</a>)}</nav>
        <div className="flex items-center gap-2">
          <MotionControl reduced={reduced} off={motionOff} paused={paused} locked={focus || !visible} interactive={interactive} motionReady={motionReady} onToggle={() => setPaused(!paused)}/>
          {!workspace && !compactNav && <button type="button" disabled={!interactive} className={startButton + ' hidden min-h-10 sm:inline-flex'} onClick={() => start('binary-search')}>Start Learning</button>}
          {workspace && <button type="button" className={secondary} disabled={!!pending} onClick={() => start(problemId)}>Start New Run</button>}
          <button type="button" className={secondary + ' xl:hidden'} aria-label="Navigation menu" disabled={!interactive} aria-expanded={menu} aria-controls="tf-mobile-nav" onClick={() => setMenu(!menu)}><Menu size={18}/></button>
        </div>
      </div>
      {menu && <nav id="tf-mobile-nav" aria-label="Mobile navigation" className="grid grid-cols-2 gap-2 border-t border-white/10 px-4 py-4 xl:hidden">{destinations.map(([label,id]) => <a key={id} href={'#'+id} onClick={event => { event.preventDefault(); navigate(id) }} className="rounded-lg p-2 text-sm hover:bg-white/10">{label}</a>)}<button type="button" className={startButton + ' min-h-10'} onClick={() => start('binary-search')}>Start Learning</button></nav>}
      {workspace && !challengeVisible && <div className="border-t border-[#92b9f2]/15 bg-[#10192b]/95 px-4 py-2 text-xs text-[#d4e3fa]">
        <div className="mx-auto flex max-w-[1260px] flex-wrap items-center gap-x-4 gap-y-1">
          <strong className="text-[#ffc291]">Target {problem.target}</strong>
          <span className="font-mono" aria-label="Sorted practice array">[{problem.values.join(', ')}]</span>
        </div>
      </div>}
    </header>
    <AnimatePresence>
    {!workspace ? <ProductHome key="home" active={!motionOff} arena={arena} interactive={interactive} onStart={start} speechSupported={speechSupported} speechNotice={speechNotice} welcomeSpeaking={speaking === 'nova-welcome'} welcomePaused={speechPaused} onWelcome={() => { const language = session?.locale ?? locale; speak('nova-welcome', novaGreetings[language], language) }} locale={session?.locale ?? locale}/> :
    <motion.main key="workspace" initial={motionOff ? false : {opacity:0,y:14,scale:.99}} animate={{opacity:1,y:0,scale:1}} transition={{duration:motionOff ? 0 : .34,ease:[.22,.75,.25,1]}} className="mx-auto max-w-[1320px] px-4 py-8 sm:px-8 sm:py-12">
      <div className="mb-7">
        <p className="mb-2 text-sm text-[#a8c3ea]">Reasoning Laboratory</p>
        <h1 ref={focusHeading} tabIndex={-1} className="text-4xl font-semibold tracking-[-.05em] sm:text-5xl">{problem.id === 'binary-search' ? 'Binary Search' : problem.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className={secondary} type="button" aria-pressed={focus} onClick={() => setFocus(!focus)}>Focus mode</button>
          <button className={secondary} type="button" aria-pressed={contrast} onClick={() => setContrast(!contrast)}>High contrast</button>
          <label className={muted}>Tutor language <select aria-label="Tutor language (starts a new run)" className="ml-1 rounded-lg border border-white/20 bg-[#121b2e] p-2" disabled={!!pending} value={locale} onChange={event => start(problemId, event.target.value as Locale)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="hinglish">Hinglish</option></select></label>
        </div>
      </div>
      {pending && <div className="mb-4 rounded-lg border border-[#8ebcff]/25 bg-[#13213a] px-4 py-3 text-sm">
        {motionOff ? <p role="status">{pending}</p> : <AITextLoading label={pending} texts={[pending]} className="text-[#e1edff]" />}
      </div>}
      {error && <p role="alert" className="mb-4 rounded-lg border border-[#ff9859]/35 bg-[#2a1a17] px-4 py-3 text-sm"><strong>{error.kind === 'redirect' ? 'Session ended' : error.kind === 'unavailable' ? 'Tutor unavailable' : 'Unable to continue'}:</strong> {error.message}
        {failed.current && <button type="button" className={secondary + ' ml-3 min-h-8'} onClick={() => {
          const previous = failed.current
          if (previous) void run(previous.endpoint, previous.learnerMessage, previous.selected, previous.language)
        }}>Retry</button>}
      </p>}
      {session?.provider === 'fallback' && <p role="status" className="mb-4 rounded-lg border border-[#8ebcff]/30 bg-[#132543] px-4 py-3 text-sm">Gemini was temporarily unavailable. This reply used the rule-based fallback.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(300px,1fr)]">
        <div className="grid min-w-0 gap-5">
          <section ref={challenge} aria-labelledby="challenge-heading" className="relative isolate overflow-hidden rounded-3xl border border-[#a3beff]/30 bg-[radial-gradient(ellipse_at_96%_5%,#68416b80,transparent_54%),linear-gradient(145deg,#202e50,#101727_65%)] p-4 shadow-[0_20px_60px_#0005] sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-3 sm:mb-7">
              <div>
                <p className="mb-2 text-xs font-semibold text-[#b9d2ff]">Practice challenge</p>
                <h2 id="challenge-heading" className="max-w-xl text-[clamp(1.55rem,4vw,2.8rem)] leading-[1.1] font-semibold tracking-[-.045em]">How does Binary Search {problem.id === 'binary-search' ? 'find' : 'search for'} <span className="text-[#ffbc94]">{problem.target}</span>?</h2>
              </div>
              <Crosshair size={25} aria-hidden="true" className="mt-1 shrink-0 text-[#ffbc94] sm:mt-2" />
            </div>
            <ArrayView values={problem.values}/>
            <details className={`${muted} mt-4`}>
              <summary className="cursor-pointer font-semibold text-[#e1e7f2]">Question Guide · Binary Search concept notes</summary>
              <p className="mt-2">Binary Search works on an ascending sorted array. Set low and high to the first and last indices. While low is at most high, calculate mid as the floor of (low + high) / 2.</p>
              <p className="mt-2">Compare the element at mid to the target. If they match, return mid. If the element is smaller, move low to mid + 1. If it is bigger, move high to mid − 1. If low passes high, the target is absent.</p>
              <p className="mt-2">Indexing starts at zero. Each comparison eliminates approximately half the remaining search space. The iterative method uses O(log n) time and O(1) extra space. This exercise uses distinct values.</p>
            </details>
          </section>
          <Card title="Your reasoning" icon={<Braces size={18} className="text-[#ffa774]"/>}>
            <form onSubmit={submit}>
              <TraceBuilder key={session?.sessionId} disabled={!ready || !allowAnswer} onInsert={addTrace} />
              <div role="tablist" aria-label="Reasoning answer input" className="mb-4 flex flex-wrap gap-2">
                <button type="button" role="tab" aria-selected={inputMode === 'type'} className={`${inputMode === 'type' ? primary : secondary} min-h-10`} onClick={() => setInputMode('type')}><Braces size={15}/> Type Answer</button>
                <button type="button" role="tab" aria-selected={inputMode === 'voice'} className={`${inputMode === 'voice' ? primary : secondary} min-h-10`} onClick={() => setInputMode('voice')}><Mic size={15}/> Voice Answer</button>
              </div>
              {inputMode === 'voice' && <VoiceAnswer
                disabled={!ready || !allowAnswer || !!pending}
                sessionId={session?.sessionId}
                fallbackLocale={session?.locale ?? locale}
                onTranscript={insertTranscript}
                onLanguageChange={setVoiceLocale}
                onActivity={(signal, amplitude) => {
                  setVoiceSignal(signal)
                  setMicrophoneAmplitude(Math.round(amplitude * 100) / 100)
                }}
              />}
              <label htmlFor="reasoning" className={`${muted} mb-2 block font-semibold text-[#e2ebfa]`}>Describe your reasoning</label>
              <p id="reasoning-hint" className={`${muted} mb-2`}>Include the starting bounds, each midpoint index and value, boundary changes, the final index, and the inspection count.</p>
              <textarea ref={reasoningInput} id="reasoning" rows={5} maxLength={2000} disabled={!ready || !allowAnswer} aria-describedby="reasoning-hint reasoning-privacy" value={reasoning} onFocus={focusReasoning} onBlur={blurReasoning} onChange={event => setReasoning(event.target.value)} onKeyDown={event => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && ready) { event.preventDefault(); submitShortcut() } }} placeholder={inputMode === 'voice' ? 'Review and edit your transcript here…' : 'Describe your search strategy…'} className="tf-reasoning-input mt-2 min-h-32 w-full resize-y rounded-xl border border-white/15 bg-[#090c15] p-3 text-base leading-relaxed placeholder:text-[#aeb8cc] disabled:cursor-not-allowed" />
              <p id="reasoning-privacy" className={`${muted} mt-1`}>{inputMode === 'voice' ? 'Review and edit the transcript before submitting. Recording and transcription do not use learner turns.' : 'Share only your reasoning. Ctrl or ⌘ + Enter submits.'}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className={primary} disabled={!allowAnswer || !!pending || !reasoning.trim()} type="submit">Submit My Reasoning <ArrowRight size={16}/></button>
                {live && <button className={secondary} type="button" disabled={!!pending || !session?.allowed.solution} onClick={() => void run('solution')}><Eye size={16}/> Show Solution</button>}
              </div>
            </form>
          </Card>
          {steps && <Replay key={session?.sessionId} steps={steps} values={problem.values} conclusion={conclusion} onPlay={setReplaying}/>}
        </div>
        <aside className="grid min-w-0 gap-5">
          <Card title="Attempt constellation" icon={<Compass size={18} className="text-[#8ebcff]"/>}>
            <p className={muted}>{session ? `${session.turnsUsed} of 3 learner turns used` : 'No active run · Up to 3 learner turns'}</p>
            <p className={muted + ' mt-1'}>{session?.clarificationsUsed ? 'Clarification used' : 'Clarification available when needed'}</p>
            <div aria-hidden="true" className="mt-3 grid grid-cols-3 gap-2">{[1,2,3].map(n => <span key={n} className={`h-1.5 rounded-full ${n <= (session?.turnsUsed ?? 0) ? 'bg-[#ff9859]' : 'bg-[#30384c]'}`} />)}</div>
          </Card>
          <Card title="NOVA" icon={<Sparkles size={18} className="text-[#8ebcff]"/>}>
            {!focus && <Nova state={novaState} amplitude={microphoneAmplitude} className="mx-auto -mt-6 h-40 w-full"/>}
            <NovaGreeting locale={session?.locale ?? locale} className="mb-3" speechSupported={speechSupported} speaking={speaking === 'nova-welcome'} paused={speechPaused} notice={speechNotice} onSpeak={() => { const language = session?.locale ?? locale; speak('nova-welcome', novaGreetings[language], language) }}/>
            {speechNotice && <p role="status" className={muted}>{speechNotice}</p>}
            {speechSupported && <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <label className={muted}>Voice <select aria-label="NOVA response voice" className="ml-1 rounded border border-white/20 bg-[#121b2e] p-1.5" value={selectedVoice} onChange={event => setSelectedVoice(event.target.value)}>
                <option value="">Automatic language voice</option>
                {speechVoices.filter(voice => voice.lang.toLowerCase().startsWith((session?.locale ?? locale) === 'hinglish' ? 'hi' : (session?.locale ?? locale))).map(voice => <option value={voice.voiceURI} key={voice.voiceURI}>{voice.name} ({voice.lang})</option>)}
              </select></label>
              <label className={muted}>Speed <select aria-label="NOVA speech speed" className="ml-1 rounded border border-white/20 bg-[#121b2e] p-1.5" value={speechRate} onChange={event => setSpeechRate(Number(event.target.value))}><option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option></select></label>
              <label className="flex items-center gap-1.5 text-[#cbd7e9]"><input type="checkbox" checked={autoRead} onChange={event => setAutoRead(event.target.checked)} /> Read new tutor replies aloud</label>
            </div>}
            <div ref={transcript} role="log" aria-label="Tutoring conversation" className="max-h-96 space-y-3 overflow-y-auto">
              {session?.messages.length ? session.messages.map(message => <div key={message.id} className="rounded-lg border border-white/10 bg-[#171d2d] p-3">
                <p className={`mb-1 text-sm font-semibold ${message.role === 'tutor' ? 'text-[#8ebcff]' : 'text-[#ffba91]'}`}>{message.type === 'hint' ? 'Hint' : message.type === 'clarification' ? 'Clarifying question' : message.role === 'tutor' ? 'NOVA' : 'You'}</p>
                <p lang={message.role === 'tutor' ? session?.locale : undefined} className={`${muted} whitespace-pre-wrap [overflow-wrap:anywhere]`}>{message.text}</p>
                {message.role === 'tutor' && speechSupported && <div className="mt-2 flex gap-2">
                  <button type="button" className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[#a8d0ff] hover:bg-white/10" onClick={() => speak(message.id, message.text)}><Volume2 size={14} aria-hidden="true"/>{speaking === message.id ? speechPaused ? 'Resume' : 'Pause' : 'Play response'}</button>
                  {speaking === message.id && <button type="button" className="rounded px-2 py-1 text-xs text-[#cbd7e9] hover:bg-white/10" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(undefined); setSpeechPaused(false) }}>Stop</button>}
                </div>}
              </div>) : <p className={muted}>Tutor feedback appears here once a run is connected.</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {live && session.turnsUsed < 2 && <button className={secondary} disabled={!ready} onClick={() => void run('message', 'I need a hint.')}><Lightbulb size={16}/> Ask for a hint</button>}
              {session && <p className={`${muted} self-center`}>{session.hintsUsed}/{session.hintLimit} hints used</p>}
            </div>
          </Card>
          {session?.assessment && <div id="insights" className="scroll-mt-24"><LiquidGlassCard glassEffect className="gap-0 rounded-3xl border border-[#8ebcff]/25 bg-[#142139]/90 text-[#e6efff] shadow-[0_18px_60px_#0005] ring-0 backdrop-blur-sm"><h2 className="mb-4 flex items-center gap-2.5 font-semibold"><Telescope size={18} className="text-[#ffa774]"/> Learning Insights</h2>
            <p className="mb-2 text-lg font-semibold text-[#ffba91]" aria-live="polite">{session.assessment.label}</p>
            <p className={muted}>{session.assessment.summary}</p>
            <dl className="my-4 grid grid-cols-3 gap-2 text-sm"><div><dt>Turns</dt><dd>{session.turnsUsed}/3</dd></div><div><dt>Hints</dt><dd>{session.hintsUsed}/{session.hintLimit}</dd></div><div><dt>Clarified</dt><dd>{session.clarificationsUsed ? 'Yes' : 'No'}</dd></div></dl>
            {session.assessment.diagnostic && <><h3 className="mb-2 text-sm font-semibold">Misconception map</h3><ul className="space-y-2">{session.assessment.diagnostic.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-white/10 p-2 text-xs">
              <span>{diagnosticConcepts.find(([id]) => id === item.id)?.[1]}</span><span className={item.status === 'demonstrated' ? 'text-[#9ff3cd]' : item.status === 'needs-practice' ? 'text-[#ffc298]' : 'text-[#bdc7dc]'}>{({ demonstrated: 'Demonstrated', 'needs-practice': 'Needs practice', insufficient: 'Insufficient evidence' })[item.status]}</span>
            </li>)}</ul></>}
            {session.assessment.observedGap && <p className={muted + ' mt-3'}>Observed gap · {session.assessment.observedGap}</p>}
            <h3 className="mb-1 mt-4 text-sm font-semibold">Your next step</h3><p className={muted}>{session.assessment.nextStep}</p>
            {arena && session.assessment.nextProblemId && <Button variant="outline" className={secondary + ' mt-3 h-auto whitespace-normal bg-transparent text-left'} onClick={() => start(session.assessment!.nextProblemId!)}>Try the recommended exercise <ArrowRight size={15}/></Button>}
          </LiquidGlassCard></div>}
        </aside>
      </div>
    </motion.main>}
    </AnimatePresence>
  </div>
}
