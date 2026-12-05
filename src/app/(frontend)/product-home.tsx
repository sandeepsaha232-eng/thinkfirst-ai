import type { PointerEvent, ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowDown, ArrowDownRight, ArrowRight, CircuitBoard, Crosshair, Eye, GitBranch, Languages, Layers3, MoveUpRight, ShieldCheck, Telescope } from 'lucide-react'
import Atmosphere from './atmosphere'
import BubbleField from './bubble-field'
import Nova, { OrbitMark } from './nova'
import { practiceProblems, type ProblemId } from '@/lib/tutor/problems'

const section = 'mx-auto max-w-[1320px] scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28 lg:px-14'
const eyebrow = 'mb-4 text-xs font-semibold uppercase tracking-[.21em] text-[#95baf4]'
const title = 'text-balance text-4xl leading-[1.02] font-semibold tracking-[-.055em] sm:text-6xl'
const body = 'max-w-xl text-base leading-relaxed text-[#bbc9df] sm:text-lg'
const panel = 'rounded-3xl border border-[#91bafd]/20 bg-[linear-gradient(145deg,#192840b3,#0d1729db)] p-6 sm:p-8'
export const startButton = 'tf-glint inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#ffae76] px-5 text-sm font-semibold text-[#161221] transition hover:-translate-y-0.5 hover:bg-[#ffc096] disabled:cursor-wait disabled:opacity-60'
const ghost = 'inline-flex min-h-12 items-center gap-3 rounded-xl border border-white/20 px-5 text-sm font-semibold text-[#e4edff] transition hover:bg-white/10'

export const destinations = [
  ['Home', 'home'], ['How It Works', 'how-it-works'], ['Meet NOVA', 'nova'], ['Challenge', 'challenge'],
  ['Practice Arena', 'practice'], ['Learning Insights', 'insights'], ['About', 'about'],
] as const

function Reveal({ children, active, className }: { children: ReactNode; active: boolean; className?: string }) {
  return <motion.div className={className} initial={false} whileInView={active ? { y: [12, 0] } : undefined} viewport={{ once: true, margin: '-30px' }} transition={{ duration: .43 }}>{children}</motion.div>
}

const stages = [
  ['Explore the problem', 'Read the Concept Card and look at what the problem is asking you to trace.'],
  ['Explain your reasoning', 'Write freely or use the Reasoning Canvas to record each comparison and boundary update.'],
  ['Receive personalised guidance', 'NOVA uses your attempt to choose a question or a progressive hint.'],
  ['Understand and improve', 'Review what you demonstrated and choose whether to try the recommended exercise.'],
]
const faqs = [
  ['Do I need prior coding knowledge?', 'No. You can complete the challenge in plain language, and the Concept Card explains Binary Search.'],
  ['How does NOVA teach?', 'NOVA evaluates the reasoning you submit and can ask a neutral question or give a progressive hint based on that attempt.'],
  ['Why are there only three attempts?', 'The limit keeps an exercise focused. The server tracks each turn and offers a deliberate stopping point.'],
  ['Can I ask for the solution?', 'Yes. Show Solution uses the current turn and ends the run with an authorised visual replay.'],
  ['Can I learn in another language?', 'Choose English, Hindi, or Bengali for NOVA’s tutoring messages. The original problem, Concept Card and worked replay remain in English.'],
  ['Can I practise again?', 'Yes. Start a new independent run any time, or pick an extension when Practice Arena is available.'],
  ['Is an account required?', 'You can enter the challenge and start learning immediately without an account.'],
]

function moveLight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return
  const bounds = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--tf-light-x', ((event.clientX - bounds.left) / bounds.width * 100) + '%')
  event.currentTarget.style.setProperty('--tf-light-y', ((event.clientY - bounds.top) / bounds.height * 100) + '%')
}

export default function ProductHome({ active, arena, interactive, onStart }: { active: boolean; arena: boolean; interactive: boolean; onStart: (id: ProblemId) => void }) {
  return <main id="home" className="scroll-mt-24">
    <noscript><p className="mx-auto max-w-[1320px] px-5 py-3 text-sm text-[#bbc9df]">Enable JavaScript to start tutoring. You can still <a className="underline" href="/technical-showcase">read about the architecture</a>.</p></noscript>
    <section onPointerMove={active ? moveLight : undefined} className="tf-hero relative isolate overflow-hidden border-b border-[#86b5ff]/15">
      <Atmosphere active={active}/>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_77%_37%,#234674a8,transparent_54%),radial-gradient(ellipse_at_91%_100%,#b251444d,transparent_50%)]"/>
      <div className="pointer-events-none absolute inset-0 isolate -z-10"><BubbleField active={active}/></div>
      <div className="mx-auto grid min-h-[min(790px,calc(100svh-66px))] max-w-[1320px] items-center gap-1 px-5 pt-14 pb-9 sm:px-8 sm:pt-20 lg:grid-cols-[1.42fr_1fr] lg:px-14">
        <div className="z-10 lg:pb-20">
          <p className={eyebrow}>The universe of understanding</p>
          <h1 className="max-w-[13ch] text-[clamp(2.95rem,7.5vw,6.9rem)] leading-[.96] font-semibold tracking-[-.073em] text-[#f0f5ff]">Don’t memorise algorithms. <span className="block text-[#ffb57e]">Learn to think.</span></h1>
          <p className={`${body} mt-6`}>Meet NOVA, your AI learning companion that guides your reasoning instead of simply revealing answers.</p>
          <div className="mt-8 flex flex-wrap gap-3"><button className={startButton} disabled={!interactive} onClick={() => onStart('binary-search')}>Start Learning <ArrowRight size={17}/></button><a className={ghost} href="#how-it-works">Explore the Experience <ArrowDownRight size={17}/></a></div>
        </div>
        <div className="tf-hero-companion relative mx-auto w-[min(81vw,465px)] lg:w-full">
          <div className="absolute inset-[15%] -z-10 rounded-full bg-[#3c7cb8]/25 blur-[65px]"/>
          <Nova className="w-full drop-shadow-[0_26px_40px_#040815a0]"/>
        </div>
        <a href="#how-it-works" className="tf-scroll-cue col-span-full inline-flex w-fit items-center gap-2 text-sm text-[#bfcee9]"><ArrowDown size={16} aria-hidden="true"/> Scroll to explore</a>
      </div>
    </section>
    <section id="how-it-works" className={section}>
      <Reveal active={active}><p className={eyebrow}>Teach. Don’t tell.</p><h2 className={title}>The work is in the thinking.</h2></Reveal>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <div className={panel}><p className="text-sm font-semibold text-[#b2bed3]">Traditional answer delivery</p><p className="mt-4 text-xl font-semibold">Question <span className="text-[#7694bb]">→</span> Immediate answer <span className="text-[#7694bb]">→</span> Passive consumption</p></div>
        <div className={`${panel} border-[#5d9dfd]/50`}><p className="text-sm font-semibold text-[#a9d0ff]">Guided learning with ThinkFirst</p><p className="mt-4 text-xl font-semibold">Question <span className="text-[#ffb57e]">→</span> Reasoning <span className="text-[#ffb57e]">→</span> Guidance <span className="text-[#ffb57e]">→</span> Understanding</p></div>
      </div>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-[#bac9e3]">Illustrative example. When searching for a word in a dictionary, a tutor might ask how you choose which pages to rule out. That question gets you to use the alphabetical order yourself.</p>
      <ol className="tf-constellation mt-14 grid gap-7 md:grid-cols-4">{stages.map(([label, copy], index) => <li key={label} className="relative"><span className="relative mb-4 grid size-9 place-items-center rounded-full border border-[#8ebeff]/60 bg-[#111c32] text-sm text-[#b8daff]">{index + 1}</span><h3 className="text-lg font-semibold">{label}</h3><p className="mt-2 text-sm leading-relaxed text-[#b5c5df]">{copy}</p></li>)}</ol>
    </section>
    <section id="nova" className="border-y border-white/10 bg-[radial-gradient(ellipse_at_26%_48%,#213e68,transparent_55%)]">
      <div className={`${section} grid items-center gap-4 md:grid-cols-2`}>
        <Nova state="listening" className="mx-auto w-full max-w-[440px]"/>
        <Reveal active={active}><p className={eyebrow}>Your learning companion</p><h2 className={title}>Meet NOVA.</h2><p className={`${body} mt-5`}>NOVA works from the reasoning you choose to share. Its expressions follow what’s happening in the run, from reviewing an attempt to presenting a completed report.</p><button className={`${startButton} mt-7`} disabled={!interactive} onClick={() => onStart('binary-search')}>Learn with NOVA <ArrowRight size={16}/></button></Reveal>
      </div>
    </section>
    <section className={section}>
      <Reveal active={active}><p className={eyebrow}>Inside the Reasoning Laboratory</p><h2 className={title}>Make your thinking visible.</h2></Reveal>
      <div className="mt-9 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <div className={panel}><p className="text-xs font-semibold uppercase tracking-widest text-[#98b6e4]">Illustrative workspace · sample values</p><div className="mt-5 grid grid-cols-5 gap-2">{[2, 5, 11, 19, 27].map(n => <span key={n} className="grid aspect-square place-items-center rounded-xl border border-[#83b2fa]/30 bg-[#10233d] font-mono text-lg">{n}</span>)}</div><p className="mt-5 text-sm text-[#c1cfe6]">Reasoning Canvas · Low / High / Mid / Value / Decision / Updated bounds</p></div>
        <div className={panel}><p className="flex items-center gap-2 text-sm font-semibold text-[#9ec8ff]"><OrbitMark className="size-7"/> Example NOVA hint</p><blockquote className="mt-5 text-xl">“Which part of a sorted range can you rule out after a comparison?”</blockquote><p className="mt-5 border-t border-white/10 pt-4 text-sm text-[#c1cfe6]">The learning report shows which checkpoints your answer demonstrated.</p></div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { Icon: CircuitBoard, label: 'Adaptive tutoring', copy: 'Questions and hints follow the trace you submitted.', wide: true },
          { Icon: GitBranch, label: 'Misconception map', copy: 'Find the specific reasoning steps that warrant another look.' },
          { Icon: Languages, label: 'Three tutor languages', copy: 'Work with NOVA in English, Hindi, or Bengali.' },
          { Icon: Layers3, label: 'Reasoning Canvas', copy: 'Record and submit your own trace.' },
          { Icon: Eye, label: 'Visual replay', copy: 'Step through authorised comparisons and boundary changes.' },
          { Icon: Telescope, label: 'Evidence-based insights', copy: 'See demonstrated skills, areas to practise, and missing evidence.', wide: true },
          { Icon: MoveUpRight, label: 'One recommended next step', copy: 'Use your completed report to choose the next exercise.', wide: true },
          { Icon: ShieldCheck, label: 'Anonymous sessions', copy: 'Runs expire after 30 minutes. No account is required.', wide: true },
        ].map(({ Icon, label, copy, wide }) => (
          <div key={label} className={panel + (wide ? ' lg:col-span-2' : '')}><Icon className="mb-4 text-[#91bcff]" size={22} aria-hidden="true"/><h3 className="font-semibold">{label}</h3><p className="mt-2 text-sm text-[#bac9e0]">{copy}</p></div>
        ))}
      </div>
    </section>
    <section id="challenge" className={`${section} pt-0 sm:pt-0`}><div className={`${panel} relative overflow-hidden border-[#e7aa82]/35`}><Crosshair className="absolute top-5 right-5 text-[#edac7d]" size={25}/><p className={eyebrow}>Official challenge</p><h2 className={title}>Binary Search</h2><p className={`${body} mt-4`}>Explain how Binary Search finds the target in the official Concept Card exercise, with up to three learner turns.</p><button className={`${startButton} mt-7`} disabled={!interactive} onClick={() => onStart('binary-search')}>Enter the official challenge <ArrowRight size={17}/></button></div></section>
    <section id="practice" className={`${section} border-t border-white/10`}>
      <p className={eyebrow}>Explore the edge cases</p><h2 className={title}>Practice Arena</h2>
      <p className={`${body} mt-4`}>{arena ? 'Choose a Binary Search extension. Each exercise starts a separate run.' : 'The official Binary Search challenge is available. Additional exercises are disabled for this deployment.'}</p>
      {arena && <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{practiceProblems.map(problem => <button key={problem.id} disabled={!interactive} onClick={() => onStart(problem.id)} className={`${panel} flex items-center justify-between gap-3 text-left transition hover:border-[#a3c6ff]/60 hover:bg-[#1b2c48]`}><span><span className="block font-semibold">{problem.title}</span><span className="mt-1 block text-sm text-[#bbc9df]">{problem.description}</span></span><ArrowRight size={16} className="shrink-0 text-[#ffb57e]"/></button>)}</div>}
    </section>
    <section id="insights" className={`${section} pt-0 sm:pt-0`}><div className={panel}><Telescope className="mb-4 text-[#ffb57e]"/><h2 className={title}>Learning Insights</h2><p className={`${body} mt-4`}>Complete a run to see your understanding label, reasoning checkpoints, and one suggested next step. Your report is based on that run.</p></div></section>
    <section id="about" className={`${section} border-t border-white/10`}>
      <div className="grid gap-10 lg:grid-cols-2"><div><p className={eyebrow}>About ThinkFirst</p><h2 className={title}>Guidance with boundaries.</h2><p className={`${body} mt-5`}>The Concept Card grounds evaluation. The server enforces the turn and hint limits, approves when the trace can be revealed, and labels rule-based replies during temporary provider outages.</p><p className="mt-4 text-sm leading-relaxed text-[#b9c9e1]">Runs are anonymous and expire after 30 minutes. Keep personal information out of your reasoning.</p></div>
      <div><h3 className="mb-4 text-2xl font-semibold">Frequently asked questions</h3><div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#111c31]">{faqs.map(([q,a]) => <details className="group px-4 py-3" key={q}><summary className="cursor-pointer py-1 text-sm font-semibold text-[#e0edff]">{q}</summary><p className="mt-2 pb-1 text-sm leading-relaxed text-[#becde6]">{a}</p></details>)}</div></div></div>
    </section>
    <section className="border-y border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,#364772,transparent_65%),linear-gradient(145deg,#14172e,#37202d)] text-center"><div className={section}><OrbitMark className="mx-auto mb-5 size-16 text-[#91bcff]"/><h2 className={title}>Your next breakthrough starts with a question.</h2><button className={`${startButton} mt-8`} disabled={!interactive} onClick={() => onStart('binary-search')}>Begin Your Learning Journey <ArrowRight size={17}/></button></div></section>
    <footer className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-8 text-sm text-[#bbc9df] sm:px-8 lg:px-14"><a href="#home" className="flex items-center gap-2 font-semibold text-[#e9f3ff]"><OrbitMark className="size-7 text-[#91bcff]"/> ThinkFirst AI</a><div className="flex flex-wrap gap-5"><a href="#challenge">Challenge</a><a href="#practice">Practice Arena</a><a href="#about">Privacy and philosophy</a><a href="/technical-showcase">Technical Showcase</a><a href="https://github.com/sandeepsaha232-eng/thinkfirst-ai">GitHub</a></div></footer>
  </main>
}
