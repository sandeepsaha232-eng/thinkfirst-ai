import type { PointerEvent, ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowDown, ArrowDownRight, ArrowRight, Braces, CircuitBoard, Crosshair, Eye, GitBranch, Languages, Layers3, Lightbulb, Mic, MoveUpRight, Pause, Play, ShieldCheck, Sparkles, Telescope } from 'lucide-react'
import AttractButton from '@/components/kokonutui/attract-button'
import WidgetGrid, { type WidgetGridItem } from '@/components/kokonutui/bento-grid'
import CardFlip from '@/components/kokonutui/card-flip'
import { LiquidGlassCard } from '@/components/kokonutui/liquid-glass-card'
import Nova, { OrbitMark } from './nova'
import NovaGreeting from './nova-greeting'
import { practiceProblems, type ProblemId } from '@/lib/tutor/problems'
import type { Locale } from '@/lib/tutor/tutor-copy'

const section = 'mx-auto max-w-[1320px] scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28 lg:px-14'
const eyebrow = 'mb-4 text-xs font-semibold uppercase tracking-[.21em] text-[#A1A1AA]'
const title = 'text-balance text-4xl leading-[1.02] font-semibold tracking-[-.055em] sm:text-6xl'
const body = 'max-w-xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg'
const panel = 'tf-glass-panel rounded-3xl p-6 sm:p-8'
export const startButton = 'tf-primary-action'
const ghost = 'tf-secondary-action'

export const destinations = [
  ['Home', 'home'], ['Learn', 'challenge'], ['Practice', 'practice'], ['Insights', 'insights'],
] as const

function Reveal({ children, active, className }: { children: ReactNode; active: boolean; className?: string }) {
  return <motion.div className={className} initial={active ? { opacity: 0, y: 14 } : false} whileInView={active ? { opacity: 1, y: 0 } : undefined} viewport={{ once: true, margin: '-30px' }} transition={{ duration: .43 }}>{children}</motion.div>
}

const stages = [
  { title: 'Explore New Problem', copy: 'Choose a fresh search challenge and start with the values in front of you.', detail: 'Try the official challenge first, then choose an independent Practice Arena problem. Each run keeps its own progress.', icon: <Crosshair size={19} /> },
  { title: 'Explain Your Reasoning', copy: 'Describe each midpoint and boundary change. Type, speak, or build a trace.', detail: 'Share the starting bounds, midpoint index and value, comparison, updated bounds, and final result. With voice, review and edit the transcript before you submit.', icon: <Braces size={19} /> },
  { title: 'Receive a Personalized Understanding', copy: 'See what your explanation demonstrated and what to practise next.', detail: 'NOVA evaluates the words you submitted, identifies demonstrated ideas and the most important gap, then selects a next step for your run.', icon: <Sparkles size={19} /> },
  { title: 'Question Guide', copy: 'Review the concept notes and use a neutral prompt when you need a nudge.', detail: 'The guide explains sorted input, midpoint selection, boundary updates, zero-based indices, and when the search ends.', icon: <Lightbulb size={19} /> },
]
const faqs = [
  ['Do I need prior coding knowledge?', 'No. You can complete the challenge in plain language, and the Concept Card explains Binary Search.'],
  ['How does NOVA teach?', 'NOVA evaluates the reasoning you submit and can ask a neutral question or give a progressive hint based on that attempt.'],
  ['Why are there only three attempts?', 'The limit keeps an exercise focused. The server tracks each turn and offers a deliberate stopping point.'],
  ['Can I ask for the solution?', 'Yes. Show Solution uses the current turn and ends the run with an authorised visual replay.'],
  ['Can I learn in another language?', 'Speak without choosing a language first. NOVA can detect supported speech, including English, Hindi, Bengali and Hinglish, then answer in those languages. You can also edit the transcript or choose a language override. The official challenge and worked replay remain unchanged.'],
  ['Can I practise again?', 'Yes. Start a new independent run any time, or pick an extension when Practice Arena is available.'],
  ['Is an account required?', 'You can enter the challenge and start learning immediately without an account.'],
]

const features: WidgetGridItem[] = [
  { Icon: CircuitBoard, label: 'Adaptive tutoring', copy: 'Questions and hints follow your trace.', href: '#nova', span: 3 },
  { Icon: GitBranch, label: 'Misconception Map', copy: 'Review the steps that need more practice.', href: '#insights', span: 3 },
  { Icon: Languages, label: 'Tutor languages', copy: 'Choose English, Hindi, Bengali, or Hinglish feedback.', href: '#about', span: 2 },
  { Icon: Mic, label: 'NOVA Voice Reasoning', copy: 'Speak in your language, review the transcript, then submit it when ready.', href: '#challenge', span: 3 },
  { Icon: Layers3, label: 'Reasoning Canvas', copy: 'Record and submit your own trace.', href: '#challenge', span: 2 },
  { Icon: Eye, label: 'Solution Replay', copy: 'Step through the authorised solution.', href: '#challenge', span: 2 },
  { Icon: Telescope, label: 'Learning Insights', copy: 'See which skills your work demonstrated.', href: '#insights', span: 3 },
  { Icon: MoveUpRight, label: 'Next exercise', copy: 'Use your report to decide what to practise.', href: '#practice', span: 3 },
  { Icon: ShieldCheck, label: 'Anonymous sessions', copy: 'Runs expire after 30 minutes. No account is required.', href: '#about', span: 6 },
].map(({ Icon, label, copy, href, span }) => ({
  id: href + label,
  title: label,
  icon: <Icon size={17} />,
  defaultSpan: span,
  render: () => <div className="flex h-full flex-col justify-between gap-1 pr-3 text-sm">
    <p className="leading-snug text-[#A1A1AA]">{copy}</p>
    <a className="inline-flex w-fit items-center gap-1 rounded py-1 text-xs font-semibold text-[#A1A1AA] hover:underline" href={href} aria-label={'Explore ' + label}>Explore <ArrowDownRight size={13} /></a>
  </div>,
}))

function ConceptPreview({ active }: { active: boolean }) {
  return <CardFlip
    label="Concept Card preview"
    motionDisabled={!active}
    className="aspect-auto h-52 w-full sm:h-48"
    faceClassName="tf-glass-card text-[#F5F5F7]"
    front={<div className="flex h-full flex-col justify-center px-5 sm:px-7">
      <p className="text-xs font-semibold text-[#A1A1AA]">Concept Card preview</p>
      <p className="mt-2 text-xl font-semibold tracking-tight">What makes a Concept Card useful?</p>
      <p className="mt-3 flex items-center gap-2 text-sm text-[#F5F5F7]">Flip to see <ArrowRight size={15} /></p>
    </div>}
    back={<div className="flex h-full flex-col justify-center px-5 sm:px-7">
      <p className="text-xs font-semibold text-[#A1A1AA]">Inside a Concept Card</p>
      <p className="mt-2 max-w-[40ch] text-base leading-relaxed">Review the rules of the algorithm before tracing the exercise yourself.</p>
      <p className="mt-3 text-sm text-[#F5F5F7]">Flip back</p>
    </div>}
  />
}

function moveLight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return
  const bounds = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--tf-light-x', ((event.clientX - bounds.left) / bounds.width * 100) + '%')
  event.currentTarget.style.setProperty('--tf-light-y', ((event.clientY - bounds.top) / bounds.height * 100) + '%')
}

export default function ProductHome({ active, arena, interactive, onStart, speechSupported, speechNotice, welcomeSpeaking, welcomePaused, onWelcome, locale, motionPaused, motionEnabled, onToggleMotion }: {
  active: boolean
  arena: boolean
  interactive: boolean
  onStart: (id: ProblemId) => void
  speechSupported: boolean
  speechNotice: string
  welcomeSpeaking: boolean
  welcomePaused: boolean
  onWelcome: () => void
  locale: Locale
  motionPaused: boolean
  motionEnabled: boolean
  onToggleMotion: () => void
}) {
  return <main id="home" className="scroll-mt-24">
    <noscript><p className="mx-auto max-w-[1320px] px-5 py-3 text-sm text-[#A1A1AA]">Enable JavaScript to start tutoring. You can still <a className="underline" href="/technical-showcase">read about the architecture</a>.</p></noscript>
    <section onPointerMove={active ? moveLight : undefined} className="tf-hero relative isolate overflow-hidden border-b border-white/10">
      <div className="mx-auto grid min-h-[min(790px,calc(100svh-66px))] max-w-[1320px] items-center gap-1 px-5 pt-14 pb-9 sm:px-8 sm:pt-20 lg:grid-cols-[1.42fr_1fr] lg:px-14">
        <div className="z-10 lg:pb-20">
          <p className={eyebrow}>The universe of understanding</p>
          <h1 className="max-w-[13ch] text-[clamp(2.95rem,7.5vw,6.9rem)] leading-[.96] font-semibold tracking-[-.073em] text-[#F5F5F7]">Don’t memorise algorithms. <span className="block text-[#A1A1AA]">Learn to think.</span></h1>
          <p className={`${body} mt-6`}>Meet NOVA, your AI learning companion. Type your reasoning or speak naturally in your language; NOVA guides your thinking instead of simply revealing answers.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3"><AttractButton className={startButton} density={.3} radius={28} motionDisabled={!active} disabled={!interactive} onClick={() => onStart('binary-search')}>Begin Learning <ArrowRight size={16}/></AttractButton><a className={ghost} href="#how-it-works">Explore the Experience <ArrowDownRight size={16}/></a><button type="button" className="tf-motion-control" disabled={!motionEnabled} aria-label={motionPaused ? 'Resume galaxy motion' : 'Pause galaxy motion'} aria-pressed={motionPaused} onClick={onToggleMotion}>{motionPaused ? <Play size={14} aria-hidden="true"/> : <Pause size={14} aria-hidden="true"/>}<span>{motionPaused ? 'Resume galaxy' : 'Pause galaxy'}</span></button></div>
        </div>
        <div className="tf-hero-companion relative mx-auto w-[min(81vw,465px)] lg:w-full">
          <div className="absolute inset-[15%] -z-10 rounded-full bg-white/[0.035] blur-[70px]"/>
          <Nova className="w-full drop-shadow-[0_26px_40px_#000000b0]"/>
        </div>
        <a href="#how-it-works" className="tf-scroll-cue col-span-full inline-flex w-fit items-center gap-2 text-sm text-[#A1A1AA]"><ArrowDown size={16} aria-hidden="true"/> Scroll to explore</a>
      </div>
    </section>
    <section id="how-it-works" className={section}>
      <Reveal active={active}><p className={eyebrow}>Teach. Don’t tell.</p><h2 className={title}>The work is in the thinking.</h2></Reveal>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {[
          { title: 'Traditional answer delivery', flow: ['Question', 'Immediate answer', 'Passive consumption'], warm: false },
          { title: 'Guided learning with ThinkFirst', flow: ['Question', 'Reasoning', 'Guidance', 'Understanding'], warm: true },
        ].map(({ title: cardTitle, flow, warm }, index) => <motion.div key={cardTitle} initial={active ? { opacity: 0, y: 14 } : false} whileInView={active ? { opacity: 1, y: 0 } : undefined} whileHover={active ? { y: -5, scale: 1.008 } : undefined} transition={{ duration: .38, delay: index * .08 }} viewport={{ once: true, amount: .25 }}>
          <LiquidGlassCard className={`tf-motion-card tf-glass-card h-full text-[#F5F5F7] shadow-[0_16px_44px_#0008] transition-colors ${warm ? 'tf-glass-card-featured' : ''}`}>
            <p className={`text-sm font-semibold ${warm ? 'text-[#A1A1AA]' : 'text-[#A1A1AA]'}`}>{cardTitle}</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold sm:text-xl">{flow.map((step, stepIndex) => <span key={step} className="inline-flex items-center gap-2">{stepIndex > 0 && <span aria-hidden="true" className={warm ? 'text-[#F5F5F7]' : 'text-[#A1A1AA]'}>→</span>}{step}</span>)}</p>
            <details className="mt-4 border-t border-white/10 pt-3 text-sm text-[#A1A1AA]"><summary className="w-fit cursor-pointer rounded py-1 font-medium text-[#A1A1AA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A1A1AA]">{warm ? 'How guided learning works' : 'Why immediate answers can fall short'}</summary><p className="mt-2 leading-relaxed">{warm ? 'Your explanation gives NOVA evidence to assess. It calls out what you got right and offers a focused hint for the next step.' : 'Seeing a result without explaining the steps makes it hard to tell which idea is clear and where more practice will help.'}</p></details>
          </LiquidGlassCard>
        </motion.div>)}
      </div>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-[#A1A1AA]">Illustrative example. When searching for a word in a dictionary, a tutor might ask how you choose which pages to rule out. That question gets you to use the alphabetical order yourself.</p>
      <div className="mt-14 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stages.map((item, index) => <motion.div key={item.title} initial={active ? { opacity: 0, y: 14 } : false} whileInView={active ? { opacity: 1, y: 0 } : undefined} transition={{ duration: .34, delay: index * .045 }} viewport={{ once: true, amount: .18 }} className="h-full">
          <CardFlip label={`${item.title} learning card`} motionDisabled={!active} className="aspect-auto h-52 w-full" faceClassName="tf-glass-card text-[#F5F5F7] shadow-[0_14px_38px_#0008]"
            front={<div className="flex h-full flex-col px-4 py-4 sm:px-5">
              <span className="mb-4 grid size-9 place-items-center rounded-xl border border-[#A1A1AA]/25 bg-[#ffffff0c] text-[#F5F5F7]">{item.icon}</span>
              <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{item.copy}</p>
              <span className="mt-auto pt-2 text-xs font-medium text-[#A1A1AA]">Turn to explore</span>
            </div>}
            back={<div className="flex h-full flex-col justify-center px-4 py-4 sm:px-5">
              <p className="text-xs font-semibold uppercase tracking-[.13em] text-[#A1A1AA]">{item.title}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">{item.detail}</p>
              <p className="mt-4 text-xs text-[#F5F5F7]">Press Enter or drag to turn back</p>
            </div>}
          />
        </motion.div>)}
      </div>
    </section>
    <section id="nova" className="border-y border-white/10 bg-[#030303]">
      <div className={`${section} grid items-center gap-4 md:grid-cols-2`}>
        <div className="mx-auto w-full max-w-[440px]">
          <Nova state="listening" className="mx-auto w-full"/>
          <NovaGreeting locale={locale} className="mx-auto mt-1 max-w-sm" speechSupported={speechSupported} speaking={welcomeSpeaking} paused={welcomePaused} notice={speechNotice} onSpeak={onWelcome}/>
        </div>
        <Reveal active={active}><p className={eyebrow}>Your learning companion</p><h2 className={title}>Meet NOVA.</h2><p className={`${body} mt-5`}>NOVA works from the reasoning you choose to share. Its expressions follow what’s happening in the run, from reviewing an attempt to presenting a completed report.</p><button className={`${startButton} mt-7`} disabled={!interactive} onClick={() => onStart('binary-search')}>Learn with NOVA <ArrowRight size={16}/></button></Reveal>
      </div>
    </section>
    <section className={section}>
      <Reveal active={active}><p className={eyebrow}>Inside the Reasoning Laboratory</p><h2 className={title}>Make your thinking visible.</h2></Reveal>
      <div className="mt-9 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <div className={panel}><p className="text-xs font-semibold uppercase tracking-widest text-[#A1A1AA]">Illustrative workspace · sample values</p><div className="mt-5 grid grid-cols-5 gap-2">{[2, 5, 11, 19, 27].map(n => <span key={n} className="grid aspect-square place-items-center rounded-xl border border-white/12 bg-white/[0.04] font-mono text-lg">{n}</span>)}</div><p className="mt-5 text-sm text-[#A1A1AA]">Reasoning Canvas · Low / High / Mid / Value / Decision / Updated bounds</p></div>
        <div className="grid gap-3"><ConceptPreview active={active}/><div className={panel}><p className="flex items-center gap-2 text-sm font-semibold text-[#A1A1AA]"><OrbitMark className="size-7"/> Example NOVA hint</p><blockquote className="mt-5 text-xl">“Which part of a sorted range can you rule out after a comparison?”</blockquote><p className="mt-5 border-t border-white/10 pt-4 text-sm text-[#A1A1AA]">The learning report shows which checkpoints your answer demonstrated.</p></div></div>
      </div>
      <div className="mt-8">
        <h3 className="text-xl font-semibold">Explore the laboratory</h3>
        <p className="mt-2 mb-4 text-sm text-[#A1A1AA]">Drag a card’s grip to rearrange it or use its corner handle to resize. Both controls work with arrow keys.</p>
        <WidgetGrid className="tf-widget-grid" items={features} motionDisabled={!active} rowHeight={148} />
      </div>
    </section>
    <section id="challenge" className={`${section} pt-0 sm:pt-0`}><div className={`${panel} relative overflow-hidden border-white/15`}><Crosshair className="absolute top-5 right-5 text-[#A1A1AA]" size={25}/><p className={eyebrow}>Official challenge</p><h2 className={title}>Binary Search</h2><p className={`${body} mt-4`}>Explain how Binary Search finds the target in the official Concept Card exercise, with up to three learner turns.</p><button className={`${startButton} mt-7`} disabled={!interactive} onClick={() => onStart('binary-search')}>Enter the official challenge <ArrowRight size={17}/></button></div></section>
    <section id="practice" className={`${section} border-t border-white/10`}>
      <p className={eyebrow}>Explore the edge cases</p><h2 className={title}>Practice Arena</h2>
      <p className={`${body} mt-4`}>{arena ? 'Choose a Binary Search extension. Each exercise starts a separate run.' : 'The official Binary Search challenge is available. Additional exercises are disabled for this deployment.'}</p>
      {arena && <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{practiceProblems.map(problem => <button key={problem.id} disabled={!interactive} onClick={() => onStart(problem.id)} className={`${panel} flex items-center justify-between gap-3 text-left transition hover:border-[#ffffff]/60 hover:bg-[#ffffff12]`}><span><span className="block font-semibold">{problem.title}</span><span className="mt-1 block text-sm text-[#A1A1AA]">{problem.description}</span></span><ArrowRight size={16} className="shrink-0 text-[#F5F5F7]"/></button>)}</div>}
    </section>
    <section id="insights" className={`${section} pt-0 sm:pt-0`}><div className={panel}><Telescope className="mb-4 text-[#F5F5F7]"/><h2 className={title}>Learning Insights</h2><p className={`${body} mt-4`}>Complete a run to see your understanding label, reasoning checkpoints, and one suggested next step. Your report is based on that run.</p></div></section>
    <section id="about" className={`${section} border-t border-white/10`}>
      <div className="grid gap-10 lg:grid-cols-2"><div><p className={eyebrow}>About ThinkFirst</p><h2 className={title}>Guidance with boundaries.</h2><p className={`${body} mt-5`}>The Concept Card grounds evaluation. The server enforces the turn and hint limits, approves when the trace can be revealed, and labels rule-based replies during temporary provider outages.</p><p className="mt-4 text-sm leading-relaxed text-[#A1A1AA]">Runs are anonymous and expire after 30 minutes. Keep personal information out of your reasoning.</p></div>
        <div><h3 className="mb-4 text-2xl font-semibold">Frequently asked questions</h3><div className="tf-glass-panel divide-y divide-white/10 rounded-2xl">{faqs.map(([q,a]) => <details className="group px-4 py-3" key={q}><summary className="cursor-pointer py-1 text-sm font-semibold text-[#F5F5F7]">{q}</summary><p className="mt-2 pb-1 text-sm leading-relaxed text-[#A1A1AA]">{a}</p></details>)}</div></div></div>
    </section>
    <section className="border-y border-white/10 bg-[#080808] text-center"><div className={section}><OrbitMark className="mx-auto mb-5 size-16 text-[#A1A1AA]"/><h2 className={title}>Your next breakthrough starts with a question.</h2><button className={`${startButton} mt-8`} disabled={!interactive} onClick={() => onStart('binary-search')}>Begin Your Learning Journey <ArrowRight size={17}/></button></div></section>
    <footer className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-8 text-sm text-[#A1A1AA] sm:px-8 lg:px-14"><a href="#home" className="flex items-center gap-2 font-semibold text-[#F5F5F7]"><OrbitMark className="size-7 text-[#A1A1AA]"/> ThinkFirst AI</a><div className="flex flex-wrap gap-5"><a href="#challenge">Challenge</a><a href="#practice">Practice Arena</a><a href="#about">Privacy and philosophy</a><a href="/technical-showcase">Technical Showcase</a><a href="https://github.com/sandeepsaha232-eng/thinkfirst-ai">GitHub</a></div></footer>
  </main>
}
