'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowLeft, ArrowRight, AudioLines, Braces, Compass, Crosshair, Eye, Layers3, Lightbulb, Pause, Play, RotateCcw, Sparkles, Telescope } from 'lucide-react'
import Atmosphere from './atmosphere'
import BubbleField from './bubble-field'
import TraceBuilder from './trace-builder'
import { post, readings, target, SessionError, type Pointers, type Session, type Step } from './session'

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

function ArrayView({ pointers }: { pointers?: Pointers }) {
  const markers = pointers ? [['Low', pointers.low, 'text-[#8ebcff]'], ['Mid', pointers.mid, 'text-[#ffac7a]'], ['High', pointers.high, 'text-[#b6c7f4]']] as const : []
  return <ol aria-label={pointers ? 'Sorted array with search pointers' : 'Sorted practice array'} className="grid grid-cols-9 gap-1 sm:gap-2">
    {readings.map((value, i) => <li key={value} className="min-w-0 text-center">
      <div className={`flex h-10 items-center justify-center rounded-lg border font-mono text-sm font-medium shadow-inner sm:h-14 sm:rounded-xl sm:text-lg ${i === pointers?.mid ? 'border-[#f79458]/70 bg-[#3a241e] text-[#ffba91]' : 'border-[#8ebcff]/20 bg-[linear-gradient(145deg,#232d48,#121a2e)] text-[#eef3ff]'}`}>{value}</div>
      <div className="mt-1 font-mono text-xs text-[#aeb8cc]" aria-label={`Index ${i}`}>{i}</div>
      <div className="mt-1 grid justify-items-center">
        {markers.filter(([, index]) => i === index).map(([label, , color]) => <span key={label} className={`text-xs font-semibold ${color}`}><ArrowDown aria-hidden="true" className="mx-auto size-3" />{label}</span>)}
      </div>
    </li>)}
  </ol>
}

function Replay({ steps }: { steps: Step[] }) {
  const [index, setIndex] = useState(0)
  const current = steps[index]
  return <Card title="Solution replay" icon={<Layers3 size={18} className="text-[#8ebcff]" />}>
    <ArrayView pointers={current} />
    <p className={`${muted} my-4`} aria-live="polite">Step {index + 1} of {steps.length}. {current.explanation}</p>
    <div className="flex flex-wrap gap-2">
      <button className={secondary} disabled={!index} onClick={() => setIndex(i => i - 1)}><ArrowLeft size={16} /> Previous</button>
      <button className={secondary} disabled={index === steps.length - 1} onClick={() => setIndex(i => i + 1)}>Next <ArrowRight size={16} /></button>
      <button className={secondary} disabled={!index} onClick={() => setIndex(0)}><RotateCcw size={16} /> Replay</button>
    </div>
  </Card>
}

export default function ThinkFirst() {
  const reduced = useReducedMotion()
  const [workspace, setWorkspace] = useState(false)
  const [paused, setPaused] = useState(false)
  const [introFinished, setIntroFinished] = useState(false)
  const [session, setSession] = useState<Session>()
  const [steps, setSteps] = useState<Step[]>()
  const [reasoning, setReasoning] = useState('')
  const insertedTrace = useRef('')
  const [pending, setPending] = useState<string>()
  const [error, setError] = useState<SessionError>()
  const request = useRef<AbortController | null>(null)
  const retry = useRef<{ signature: string; id: string } | null>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const focusHeading = useRef((node: HTMLHeadingElement | null) => node?.focus({ preventScroll: true })).current
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight
  }, [session])
  useEffect(() => {
    const timer = window.setTimeout(() => setIntroFinished(true), 8500)
    return () => window.clearTimeout(timer)
  }, [])

  async function run(endpoint: 'start' | 'message' | 'solution', learnerMessage = reasoning) {
    if (request.current || (endpoint !== 'start' && !session)) return
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 27000)
    request.current = controller
    setError(undefined)
    setPending(endpoint === 'start' ? 'Starting your run…' : endpoint === 'solution' ? 'Opening the worked solution…' : 'Waiting for your tutor…')
    try {
      const body = endpoint === 'start' ? { problemId: 'binary-search' }
        : { sessionId: session?.sessionId, ...(endpoint === 'message' ? { action: 'answer', learnerMessage } : {}) }
      const signature = JSON.stringify([endpoint, body])
      const id = retry.current?.signature === signature ? retry.current.id : crypto.randomUUID()
      retry.current = { id, signature }
      const result = await post(endpoint, { ...body, requestId: id }, controller.signal)
      if (endpoint !== 'start' && result.session.sessionId !== session?.sessionId) throw new SessionError('The response didn’t match your current run.')
      setSession(result.session)
      retry.current = null
      setSteps(result.steps)
      if (result.session.status === 'redirect') {
        setSteps(undefined)
        setError(new SessionError('This run can’t continue. Start a new run to return to the exercise.', 'redirect'))
      } else if (endpoint !== 'solution' && (endpoint === 'start' || learnerMessage === reasoning)) {
        setReasoning('')
        insertedTrace.current = ''
      }
    } catch (cause) {
      const issue = cause instanceof SessionError ? cause : new SessionError('Couldn’t reach the tutor. Please try again.', 'unavailable')
      if (issue.kind === 'redirect') { setSession(undefined); setSteps(undefined); retry.current = null }
      setError(issue)
    } finally {
      window.clearTimeout(timeout)
      request.current = null
      setPending(undefined)
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (session?.allowed.answer) void run('message')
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
  const motionOff = !!reduced || paused
  const live = session?.status === 'active'
  const ready = !pending && live
  const allowAnswer = !!(live && session?.allowed.answer)

  return <div className="relative isolate min-h-dvh bg-[radial-gradient(ellipse_at_75%_10%,#1c284d,transparent_46%),radial-gradient(ellipse_at_4%_87%,#2e1b28,transparent_52%),linear-gradient(#080b14,#0c1121)] font-sans text-[#f1f4fa] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#8ebcff]">
    {workspace && <BubbleField active={!motionOff} quiet />}
    <header className="relative z-20 border-b border-white/10 bg-[#0b0d16]/75 backdrop-blur">
      <div className="mx-auto flex min-h-[72px] max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-8">
        <div className="flex items-center gap-3 text-lg font-semibold tracking-tight">
          <span className="grid size-10 place-items-center rounded-xl border border-[#ff9859]/40 bg-[#ff9859]/10 text-[#ffa774]"><AudioLines size={22}/></span>
          ThinkFirst <span className="-ml-2 text-[#ffa774]">AI</span>
        </div>
        <div className="flex items-center gap-2">
          {!reduced && <button className={secondary} aria-label={paused ? 'Resume background animation' : 'Pause background animation'} onClick={() => setPaused(value => !value)}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}<span className={workspace ? 'hidden sm:inline' : undefined}>{paused ? 'Resume motion' : 'Pause motion'}</span></button>}
          {workspace && <button className={secondary} disabled={!!pending} onClick={() => void run('start')}><RotateCcw size={16} aria-hidden="true" /> <span>Start New Run</span></button>}
        </div>
      </div>
    </header>
    <AnimatePresence mode="wait">
    {!workspace ? <motion.main key="intro" exit={{opacity:0}} transition={{duration:motionOff ? 0 : .25}} className="relative isolate flex min-h-[calc(100dvh-73px)] items-center overflow-hidden bg-[radial-gradient(ellipse_at_78%_38%,#142a56,transparent_50%),radial-gradient(ellipse_at_65%_80%,#472314,transparent_50%)]">
      <Atmosphere active={!motionOff && !introFinished} />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#080a10_5%,#080a10df_35%,#080a1033_80%),linear-gradient(0deg,#080a10,transparent_26%)]"/>
      <div className="pointer-events-none absolute inset-0 isolate"><BubbleField active={!motionOff} /></div>
      <div className="relative mx-auto w-full max-w-[1320px] px-5 py-20 sm:px-8 lg:px-14">
        <div className="max-w-[720px]">
          <h1 className="text-[clamp(3.15rem,9vw,7.5rem)] font-semibold leading-[.98] tracking-[-.075em]">
            {['Teach,', 'Don’t', 'Tell'].map((word, index) => <span key={word}>{index ? ' ' : ''}<motion.span initial={motionOff ? false : {opacity:0,y:23}} animate={{opacity:1,y:0}} transition={{delay:motionOff ? 0 : .38 + index * .14,duration:motionOff ? 0 : .55}} className={`inline-block ${index ? 'text-[#ffa774] [text-shadow:0_0_34px_#ff98594d]' : ''}`}>{word}</motion.span></span>)}
          </h1>
          <motion.div initial={motionOff ? false : {opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:motionOff ? 0 : .72}}>
            <p className="mt-7 max-w-[450px] text-base leading-relaxed text-[#c2ccdf] sm:text-lg">Learn Binary Search by explaining your reasoning. Your tutor asks questions and offers hints without giving away the answer.</p>
            <button className={`${primary} mt-8 min-h-12 px-5`} onClick={() => { setWorkspace(true); void run('start') }}>Begin Learning <ArrowRight size={18}/></button>
          </motion.div>
        </div>
      </div>
    </motion.main> :
    <motion.main key="workspace" initial={motionOff ? false : {opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:motionOff ? 0 : .24}} className="mx-auto max-w-[1320px] px-4 py-8 sm:px-8 sm:py-12">
      <div className="mb-7">
        <h1 ref={focusHeading} tabIndex={-1} className="text-4xl font-semibold tracking-[-.05em] sm:text-5xl">Binary Search</h1>
      </div>
      {pending && <p role="status" className="mb-4 rounded-lg border border-[#8ebcff]/30 bg-[#132543] px-4 py-3 text-sm">{pending}</p>}
      {error && <p role="alert" className="mb-4 rounded-lg border border-[#ff9859]/35 bg-[#2a1a17] px-4 py-3 text-sm"><strong>{error.kind === 'redirect' ? 'Session ended' : error.kind === 'unavailable' ? 'Tutor unavailable' : 'Unable to continue'}:</strong> {error.message}</p>}
      {session?.provider === 'fallback' && <p role="status" className="mb-4 rounded-lg border border-[#8ebcff]/30 bg-[#132543] px-4 py-3 text-sm">Gemini was temporarily unavailable. This reply used the rule-based fallback.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(300px,1fr)]">
        <div className="grid min-w-0 gap-5">
          <section aria-labelledby="challenge-heading" className="relative isolate overflow-hidden rounded-3xl border border-[#a3beff]/30 bg-[radial-gradient(ellipse_at_96%_5%,#68416b80,transparent_54%),linear-gradient(145deg,#202e50,#101727_65%)] p-4 shadow-[0_20px_60px_#0005] sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-3 sm:mb-7">
              <div>
                <p className="mb-2 text-xs font-semibold text-[#b9d2ff]">Practice challenge</p>
                <h2 id="challenge-heading" className="max-w-xl text-[clamp(1.55rem,4vw,2.8rem)] leading-[1.1] font-semibold tracking-[-.045em]">How does Binary Search find <span className="text-[#ffbc94]">{target}</span>?</h2>
              </div>
              <Crosshair size={25} aria-hidden="true" className="mt-1 shrink-0 text-[#ffbc94] sm:mt-2" />
            </div>
            <ArrayView />
            <details className={`${muted} mt-4`}>
              <summary className="cursor-pointer font-semibold text-[#e1e7f2]">Binary Search concept notes</summary>
              <p className="mt-2">Binary Search works on an ascending sorted array. Set low and high to the first and last indices. While low is at most high, calculate mid as the floor of (low + high) / 2.</p>
              <p className="mt-2">Compare the element at mid to the target. If they match, return mid. If the element is smaller, move low to mid + 1. If it is bigger, move high to mid − 1. If low passes high, the target is absent.</p>
              <p className="mt-2">Indexing starts at zero. Each comparison eliminates approximately half the remaining search space. The iterative method uses O(log n) time and O(1) extra space. This exercise uses distinct values.</p>
            </details>
          </section>
          <Card title="Your reasoning" icon={<Braces size={18} className="text-[#ffa774]"/>}>
            <form onSubmit={submit}>
              <TraceBuilder key={session?.sessionId} disabled={!ready || !allowAnswer} onInsert={addTrace} />
              <label htmlFor="reasoning" className={`${muted} mb-2 block`}>Include the starting bounds, each midpoint index and value, boundary changes, the final index, and the inspection count.</label>
              <textarea id="reasoning" rows={4} maxLength={2000} disabled={!ready || !allowAnswer} aria-describedby="reasoning-privacy" value={reasoning} onChange={event => setReasoning(event.target.value)} placeholder="Describe your search strategy…" className="w-full resize-y rounded-lg border border-white/15 bg-[#090c15] p-3 text-base placeholder:text-[#aeb8cc] disabled:cursor-not-allowed" />
              <p id="reasoning-privacy" className={`${muted} mt-1`}>Share only your reasoning. Leave out personal information.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className={primary} disabled={!allowAnswer || !!pending} type="submit">Submit Answer <ArrowRight size={16}/></button>
                {live && <button className={secondary} type="button" disabled={!!pending || !session?.allowed.solution} onClick={() => void run('solution')}><Eye size={16}/> Show Solution</button>}
              </div>
            </form>
          </Card>
          {steps && <Replay key={session?.sessionId} steps={steps}/>}
        </div>
        <aside className="grid min-w-0 gap-5">
          <Card title="Run progress" icon={<Compass size={18} className="text-[#8ebcff]"/>}>
            <p className={muted}>{session ? `${session.turnsUsed} of 3 learner turns used` : 'No active run · Up to 3 learner turns'}</p>
            <div aria-hidden="true" className="mt-3 grid grid-cols-3 gap-2">{[1,2,3].map(n => <span key={n} className={`h-1.5 rounded-full ${n <= (session?.turnsUsed ?? 0) ? 'bg-[#ff9859]' : 'bg-[#30384c]'}`} />)}</div>
          </Card>
          <Card title="AI tutor" icon={<Sparkles size={18} className="text-[#8ebcff]"/>}>
            <div ref={transcript} role="log" aria-label="Tutoring conversation" className="max-h-96 space-y-3 overflow-y-auto">
              {session?.messages.length ? session.messages.map(message => <div key={message.id} className="rounded-lg border border-white/10 bg-[#171d2d] p-3">
                <p className={`mb-1 text-sm font-semibold ${message.role === 'tutor' ? 'text-[#8ebcff]' : 'text-[#ffba91]'}`}>{message.type === 'hint' ? 'Hint' : message.type === 'clarification' ? 'Clarifying question' : message.role === 'tutor' ? 'ThinkFirst tutor' : 'You'}</p>
                <p className={`${muted} whitespace-pre-wrap [overflow-wrap:anywhere]`}>{message.text}</p>
              </div>) : <p className={muted}>Tutor feedback appears here once a run is connected.</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {live && session.turnsUsed < 2 && <button className={secondary} disabled={!ready} onClick={() => void run('message', 'I need a hint.')}><Lightbulb size={16}/> Ask for a hint</button>}
              {session && <p className={`${muted} self-center`}>{session.hintsUsed}/{session.hintLimit} hints used</p>}
            </div>
          </Card>
          {session?.assessment && <Card title="Understanding summary" icon={<Telescope size={18} className="text-[#ffa774]"/>}>
            <div className="[overflow-wrap:anywhere]" aria-live="polite"><p className="mb-2 text-sm font-semibold text-[#ffba91]">{session.assessment.label}</p><p className={muted}>{session.assessment.summary}</p><h3 className="mb-1 mt-4 text-sm font-semibold">Your next step</h3><p className={muted}>{session.assessment.nextStep}</p></div>
          </Card>}
        </aside>
      </div>
    </motion.main>}
    </AnimatePresence>
  </div>
}
