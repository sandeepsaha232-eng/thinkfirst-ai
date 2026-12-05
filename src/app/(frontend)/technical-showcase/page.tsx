import type { Metadata } from 'next'
import { buildTestEvidence, description, features, limitations, production, repository, requirements, scenarios } from '@/lib/evaluation/evidence'

export const metadata: Metadata = {
  title: 'Technical Showcase | ThinkFirst AI',
  description: 'Inspect NOVA’s tutoring rules, evaluation evidence, security controls, and reproducible tests.',
  alternates: { canonical: production + '/technical-showcase' },
  openGraph: { title: 'Technical Showcase | ThinkFirst AI', description: 'Architecture, tutoring rules, and reproducible evidence for ThinkFirst AI.', url: production + '/technical-showcase' },
}

const panel = 'rounded-2xl border border-[#8bb5f6]/25 bg-[#111e36] p-4 sm:p-6'
const heading = 'text-2xl font-semibold tracking-tight sm:text-3xl'
const status = {
  'production-blocked': 'Production blocked',
  automated: 'Automated evidence',
  'verified-with-mocks': 'Verified with a mock model',
  'browser-verified': 'Browser-verified',
}

export default function TechnicalShowcase() {
  const evidence = buildTestEvidence()
  return <main id="showcase" className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,#284465,transparent_48%),linear-gradient(#0a1224,#0d1626)] px-5 py-10 text-[#eaf1ff] sm:px-8 sm:py-16">
    <div className="mx-auto max-w-[1120px] space-y-12">
      <nav className="flex flex-wrap gap-5 text-sm font-medium text-[#b5d6ff]" aria-label="Technical showcase navigation">
        <a className="underline underline-offset-4" href="/">ThinkFirst AI home</a><a className="underline underline-offset-4" href="/#challenge">Official challenge</a><a className="underline underline-offset-4" href="/evaluation.json">Evaluation manifest</a><a className="underline underline-offset-4" href={repository}>Public source repository</a>
      </nav>
      <header><h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">ThinkFirst AI Technical Showcase</h1><p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#c9d9f1]">{description}</p></header>
      <section aria-labelledby="build-title" className={panel}><h2 id="build-title" className={heading}>Build and verification</h2>
        <p className="mt-3">{evidence.status === 'passed' ? `${evidence.passed}/${evidence.total} automated policy and mock-model tests passed during this production build.` : 'This build has no recorded automated test result.'}</p>
        <p className="mt-2 text-[#ffc390]">Live Gemini grading has not passed its production check.</p>
        <p className="mt-2 text-sm text-[#cadaf4]">The mock suite verifies application policy. The separate Gemini integration test requires valid server credentials.</p>
      </section>
      <section aria-labelledby="requirements-title"><h2 id="requirements-title" className={heading}>Challenge traceability</h2><ul className="mt-4 grid gap-3 md:grid-cols-2">{requirements.map(item => (
        <li key={item.id} className={panel}><h3 className="font-semibold">{item.title}</h3><p className="mt-1 text-sm font-medium text-[#b5d6ff]">{item.id} · {status[item.status]}</p><p className="mt-2 text-sm leading-relaxed text-[#cadaf4]">{item.evidence}</p>
          <div className="mt-3 flex gap-4 text-xs"><a className="underline" href={repository + '/blob/main/' + item.source}>Implementation for {item.id}</a><a className="underline" href={repository + '/blob/main/' + item.test}>Test evidence for {item.id}</a></div></li>
      ))}</ul></section>
      <section aria-labelledby="architecture-title" className={panel}><h2 id="architecture-title" className={heading}>Architecture and tutoring rules</h2>
        <p className="mt-3 leading-relaxed text-[#cadaf4]">The React interface sends same-origin requests to Next.js. A cookie-bound Redis run holds the turn and hint counters. Gemini proposes a classification, evidence and a hint focus from the Concept Card. The server validates those fields and decides what to reveal.</p>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-[#dde9fa]"><li>A complete explanation ends the run with an official understanding label.</li><li>Incomplete explanations get progressive hints. A first-turn neutral clarification leaves at most one hint.</li><li>A final unsuccessful turn or explicit solution request opens the authorized replay. The server ends the run and produces one recommendation.</li></ol>
        <h3 className="mt-5 font-semibold">NOVA Voice Reasoning — Speak Your Thoughts</h3><p className="mt-2 leading-relaxed text-[#cadaf4]">After an explicit microphone action, the browser records for at most 75 seconds, measures actual microphone amplitude for NOVA’s waveform, and converts the recording to small 16 kHz mono WAV audio. A cookie-bound, rate-limited endpoint sends that audio inline to the existing configured, audio-capable Gemini model. It validates a transcript and language metadata, but never changes the run, accesses the reference trace, or produces tutoring feedback. The learner reviews and edits the transcript in the existing reasoning composer; only its Submit My Reasoning action enters the usual state machine.</p>
        <p className="mt-2 leading-relaxed text-[#cadaf4]">A dedicated Gemini 3.5 Transcribe model is documented for automatic detection across 85+ languages and code-switching, but uses the Files API. This implementation does not upload audio files; it reuses the configured Gemini model and inline audio instead. Provider documentation confirms audio input for the default Gemini 3.1 Flash-Lite model. Real provider and device tests are not recorded, and actual quota, pricing tier, and free-tier data terms depend on the configured Google project.</p>
        <h3 className="mt-5 font-semibold">Security and privacy</h3><p className="mt-2 leading-relaxed text-[#cadaf4]">The server checks input, origin, session ownership and rate limits. Request IDs and atomic transitions prevent duplicate commits. Keys stay server-side, sessions expire, and learner code is never executed.</p>
        <p className="mt-2 leading-relaxed text-[#cadaf4]">Raw voice audio is not stored by ThinkFirst or written to Redis/logs. It is sent to Google Gemini only after recording stops. Google documents that free-tier API content may be used to improve its products; learners should avoid recording sensitive details and review <a className="underline" href="https://ai.google.dev/gemini-api/terms">Google’s API terms</a>.</p>
      </section>
      <section aria-labelledby="features-title"><h2 id="features-title" className={heading}>Learning features</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{features.map(([name, purpose]) => <article key={name} className={panel}><h3 className="font-semibold">{name}</h3><p className="mt-2 text-sm text-[#cadaf4]">{purpose}</p></article>)}</div></section>
      <section aria-labelledby="scenarios-title"><h2 id="scenarios-title" className={heading}>Reproduce the learning flow</h2><dl className="mt-4 space-y-3">{scenarios.map(([name, action, expected]) => <div key={name} className={panel}><dt className="font-semibold">{name}</dt><dd className="mt-2 text-sm leading-relaxed text-[#cadaf4]">{action}<br/><strong className="text-[#eaf1ff]">Expected behaviour</strong> {expected}</dd></div>)}</dl></section>
      <section aria-labelledby="limits-title" className={panel}><h2 id="limits-title" className={heading}>Known limitations</h2><ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-[#cadaf4]">{limitations.map(item => <li key={item}>{item}</li>)}</ul></section>
      <footer className="flex flex-wrap gap-5 text-sm text-[#b5d6ff]"><a className="underline" href={repository + '/blob/main/EVALUATION.md'}>Full evaluation evidence</a><a className="underline" href={repository + '/actions'}>GitHub Actions runs</a><a className="underline" href={repository + '/blob/main/EVALUATION-AUDIT.md'}>Evaluation audit</a></footer>
    </div>
  </main>
}
