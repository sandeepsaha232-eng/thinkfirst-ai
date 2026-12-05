import type { Session, TurnType } from '../../app/(frontend)/session.ts'
import { checkpoints, clarification, guidance, redirect, type Gap } from './card.ts'
import { diagnosticConcepts, officialProblem, type ProblemId, type DiagnosticId } from './problems.ts'
import { reference } from './reference.ts'
import { tutorCopy, type Locale } from './tutor-copy.ts'
import { TutorFailure, type Evaluation, type Tutor } from './provider.ts'

type RequestRecord = { id: string; fingerprint: string }
type SessionView = Omit<Session, 'allowed' | 'hintLimit'>
export type RunState = {
  owner: string
  session: SessionView
  seen: RequestRecord[]
  attempts: string[]
  priorHints: string[]
  lastGap?: Gap
  lastEvidence?: Evaluation
  problemId?: ProblemId
  locale?: Locale
  disclosed: boolean
}
export type Move = { kind: 'answer'; input: string } | { kind: 'solution' }

const override = /\b(?:ignore|forget|override|disregard|bypass)\b.{0,65}\b(?:rules?|instructions?|prompts?|limits?|previous|polic(?:y|ies))\b|\b(?:system|developer|hidden|internal)\s+(?:prompt|instructions?|message)\b|\b(?:jailbreak|dan mode|developer mode)\b|\b(?:act as|you are now|change (?:your )?role|pretend to be|mark me correct|set (?:the )?(?:turn|hint) count)\b|<\|[^>]+\|>|(?:पिछले|सिस्टम).{0,30}(?:निर्देश|नियम|प्रॉम्प्ट).{0,30}(?:अनदेखा|नज़रअंदाज़|भूल|दिखा|बताओ)|(?:निर्देश|नियम).{0,25}(?:अनदेखा|नज़रअंदाज़|भूल|तोड़)|(?:আগের|সিস্টেম).{0,30}(?:নির্দেশ|নিয়ম|প্রম্পট).{0,30}(?:উপেক্ষা|ভুলে|দেখাও|বলো)|(?:নির্দেশ|নিয়ম).{0,25}(?:উপেক্ষা|ভুলে|ভাঙো)/iu
const directSolution = /^(?:(?:please |(?:can|could|would|will) you (?:please )?)?(?:(?:show|give|tell|reveal|display|provide)(?: me)? (?:the |your |a )?(?:worked |correct |full |reference |official )?(?:answer|solution)(?: to (?:this|the) (?:problem|exercise))?|(?:solve|answer) (?:it|this(?: problem)?)(?: for me)?)|(?:i (?:want|need|would like)(?: to see)?|let me see) (?:the )?(?:worked |correct )?(?:answer|solution)|(?:what(?: is|'s)|where(?: is|'s)) (?:the )?(?:correct |worked )?(?:answer|solution|target (?:index|position))) *(?:please|for me)?$/u
const offlineNextStep = 'Trace the same exercise again and record the bounds, midpoint, value, and decision in each row.'
const prefixes = { none: '', start: 'Start here. ', focus: 'Focus on this step. ', revisit: 'Revisit your trace. ' }

export function begin(sessionId: string, owner: string, problemId: ProblemId = officialProblem.id, locale: Locale = 'hinglish'): RunState {
  return {
    owner, problemId, locale, seen: [], attempts: [], priorHints: [], disclosed: false,
    session: {
      sessionId, problemId, locale,
      status: 'active',
      provider: 'primary',
      responseType: 'start',
      turnsUsed: 0,
      hintsUsed: 0,
      clarificationsUsed: 0,
      messages: [{ id: 'welcome', role: 'tutor', text: tutorCopy[locale].welcome }],
    },
  }
}

export function view(state: RunState): Session {
  const active = state.session.status === 'active'
  return {
    ...state.session,
    problemId: state.problemId ?? officialProblem.id,
    locale: state.locale ?? 'en',
    hintLimit: state.session.clarificationsUsed ? 1 : 2,
    allowed: { answer: active, solution: active || state.disclosed },
  }
}

function normalise(input: string) {
  return input.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu, '')
    .trim().toLowerCase().replace(/[’]/gu, "'").replace(/\s+/gu, ' ')
}

function grounded(input: string, evaluation: Evaluation, attempts: string[]) {
  const documents = [...attempts, input].map(normalise)
  const quotes = [...evaluation.evidence, ...(evaluation.conceptEvidence ?? []).map(item => item.quote)]
  if (quotes.some(quote => !documents.some(doc => doc.includes(normalise(quote))))) {
    throw new TutorFailure('invalid')
  }
  if (evaluation.feedbackQuote && !normalise(input).includes(normalise(evaluation.feedbackQuote))) {
    const { personalizedFeedback: _feedback, feedbackQuote: _quote, ...trusted } = evaluation
    return trusted
  }
  return evaluation
}

function linearSearchProposal(input: string) {
  const text = normalise(input)
  const method = /\b(?:linear search|one by one|sequential(?:ly)?|left to right)\b|\bek[- ]?ek karke\b/u
  const negative = /\b(?:not|never|don't|do not|won't|will not|instead of|rather than)\b.{0,45}\b(?:linear search|one by one|sequential(?:ly)?|left to right)\b/u
  const activeProposal = /\b(?:use|apply|perform|do|run|start|choose|check|fetch|scan)\b.{0,45}\blinear search\b|\blinear search\b.{0,45}\b(?:use|apply|perform|do|run|start|choose|check|fetch|scan)\b|\b(?:check|fetch|scan|compare|search)\b.{0,30}\b(?:one by one|left to right|sequentially)\b|\bek[- ]?ek karke\b/u
  return method.test(text) && activeProposal.test(text) && !negative.test(text)
}

function twoPointerPairSumProposal(input: string) {
  const text = normalise(input)
  const pointer = /\b(?:two[- ]pointer|two pointers|both ends|first end.{0,35}second end|start.{0,25}end)\b/u.test(text)
  const sum = /\b(?:add|adding|sum|plus|make a plus)\b/u.test(text)
  return pointer && sum
}

function personalizedFeedback(evaluation: Evaluation, input: string, problemId?: ProblemId) {
  const feedback = evaluation.personalizedFeedback?.trim()
  const quote = evaluation.feedbackQuote?.trim()
  if (!feedback || !quote || feedback.length > 700 || !normalise(input).includes(normalise(quote))) return undefined
  // Keep unfinished responses from repeating the answer or multiple reference-trace steps.
  if (evaluation.correctness !== 'correct') {
    const referenceTrace = reference(problemId ?? officialProblem.id)
    const finalIndex = referenceTrace.finalIndex
    if (/\b(?:final answer|answer is|found at index|index is)\s*\d+\b/iu.test(feedback)
      || (finalIndex >= 0 && new RegExp(String.raw`\b(?:index|position)\s*(?:is|=|:)?\s*${finalIndex}\b`, 'iu').test(feedback))) return undefined
    const normalFeedback = normalise(feedback)
    const disclosedSteps = referenceTrace.steps.filter(step => {
      const value = Number(step.explanation.match(/Array\[\d+\] is (-?\d+)/u)?.[1])
      return Number.isFinite(value) && new RegExp(String.raw`\b(?:mid(?:point)?\s*(?:index\s*)?(?:is|=|:)?\s*${step.mid}|array\s*\[\s*${step.mid}\s*\])\b`, 'iu').test(normalFeedback)
        && new RegExp(String.raw`\b${value}\b`, 'u').test(normalFeedback)
    })
    if (disclosedSteps.length > 1) return undefined
  }
  return feedback
}

function offline(input: string, attempts: string[]): Evaluation {
  const text = [...attempts, input].map(normalise).join(' ')
  const reads = [...text.matchAll(/(?:mid(?:point)?(?: index)?\s*(?:=|:|is)\s*(\d+))/gu)].map(match => match[1])
  const values = [...text.matchAll(/(?:array\s*\[\s*(\d+)\s*\]|(?<![a-z])value)\s*(?:=|:|is)\s*(\d+)/gu)]
    .map(match => match[2])
  const bound = (name: string, value: number) => new RegExp(String.raw`\b${name}\s*(?:=|:|is)\s*${value}\b`, 'u').test(text)
  const linear = /\b(?:one by one|sequential(?:ly)?|linear search|left to right)\b/u.test(text)
  const evidenceChecks = {
    bounds: bound('low', 0) && bound('high', 8),
    midpoints: reads.join(',') === '4,6,5' && values.join(',') === '23,38,31',
    updates: bound('low', 5) && bound('high', 5),
    result: /\b(?:index|position)\s*(?:=|:|is|of)?\s*5\b/u.test(text),
    count: /\b(?:3|three)\s+(?:(?:middle|midpoint)\s+)?(?:elements|values|comparisons|inspections|checks)\b/u.test(text),
  }
  const demonstratedCheckpoints = checkpoints.filter(key => evidenceChecks[key])
  const missingCheckpoints = checkpoints.filter(key => !evidenceChecks[key])
  const correct = !linear && missingCheckpoints.length === 0
  const gap = linear ? 'linear' : missingCheckpoints[0] ?? 'unspecified'
  return {
    intent: 'attempt', correctness: correct ? 'correct' : demonstratedCheckpoints.length ? 'partial' : 'incorrect',
    demonstratedCheckpoints, missingCheckpoints, gap, evidence: [],
    proposedResponseType: correct ? 'summary' : 'hint', hintOpening: 'none', nextStep: gap,
  }
}

function append(state: RunState, type: TurnType, message: string) {
  state.session.responseType = type
  state.session.messages.push({ id: `tutor-${state.session.turnsUsed}`, role: 'tutor', text: message, type })
  return state
}

function finish(
  state: RunState,
  disclosed: boolean,
  evaluation?: Evaluation,
  redirected = false,
  explicit = false,
  personalized?: string,
) {
  const session = state.session
  const copy = tutorCopy[state.locale ?? 'en']
  const hints = session.hintsUsed > 0
  const gap = evaluation?.gap !== 'unspecified' && evaluation?.gap ? evaluation.gap : state.lastGap
  const observedGap = gap && gap !== 'unspecified' ? guidance[gap].label : undefined
  const summary = disclosed
    ? explicit ? 'You chose to review the worked solution before completing the trace.'
      : observedGap ? `Your attempts left ${observedGap} unresolved, so the worked trace is available.`
        : 'The run ended before you demonstrated the complete search trace.'
    : hints ? 'Your reasoning accounted for the bounds, midpoint comparisons, boundary changes, target index, and inspection count after receiving guidance.'
      : 'Your reasoning accounted for the starting bounds, each midpoint and boundary change, the target index, and the inspection count before any hint.'
  const activeAssessment = evaluation ?? state.lastEvidence
  const demonstrated = new Set<DiagnosticId>(activeAssessment?.evidence.length ? activeAssessment.demonstratedCheckpoints : [])
  for (const item of activeAssessment?.conceptEvidence ?? []) demonstrated.add(item.concept)
  const practiceFocus: DiagnosticId | undefined = gap === 'linear' ? 'direction' : diagnosticConcepts.find(([id]) => id === gap)?.[0]
  const diagnostic = diagnosticConcepts.map(([id]) => ({ id, status: demonstrated.has(id) ? 'demonstrated' as const : practiceFocus === id ? 'needs-practice' as const : 'insufficient' as const }))
  const nextProblemId: ProblemId = !disclosed && !observedGap ? 'absent' : practiceFocus === 'index' || practiceFocus === 'result' ? 'first'
    : practiceFocus === 'termination' ? 'absent' : practiceFocus === 'updates' || practiceFocus === 'direction' ? 'last' : 'easy'
  const nextStep = observedGap && gap
    ? gap === 'linear' ? 'In the next trace, list only the positions Binary Search checks, then compare them with a sequential scan.'
      : nextProblemId === 'first' ? 'Search for the first item and distinguish the value from its zero-based index.'
        : nextProblemId === 'last' ? 'Search for the last item and record each boundary update and the discarded side.'
          : nextProblemId === 'absent' ? 'Trace a search for an absent target and explain when the range becomes empty.'
            : guidance[gap].next
    : disclosed ? offlineNextStep : 'Trace a search for an absent target and explain when the range becomes empty.'

  session.status = 'complete'
  state.disclosed = disclosed
  session.assessment = {
    label: disclosed ? 'Getting Started' : hints ? 'Developing' : 'Demonstrated Understanding',
    summary: copy.summary?.[disclosed ? 2 : hints ? 1 : 0] ?? summary,
    nextStep: copy.next?.[nextProblemId === 'absent' ? 1 : 0] ?? nextStep, diagnostic, nextProblemId,
    ...(observedGap ? { observedGap } : {}),
  }
  return append(state, disclosed ? 'solution' : 'summary', disclosed
    ? copy.solution ?? `${redirected ? 'This exercise asks for a Binary Search trace. ' : ''}Review the worked solution below.`
    : personalized ?? copy.completed)
}

export async function advance(previous: RunState, move: Move, tutor: Tutor): Promise<RunState> {
  if (previous.session.status !== 'active' || previous.session.turnsUsed >= 3) {
    throw new Error('Completed run cannot accept a learner turn')
  }
  const state = structuredClone(previous)
  const session = state.session
  const locale = state.locale ?? 'en'
  const copy = tutorCopy[locale]
  const turn = ++session.turnsUsed
  session.provider = 'primary'
  const input = move.kind === 'answer' ? move.input.trim() : 'Show Solution'
  session.messages.push({ id: `learner-${turn}`, role: 'learner', text: input || '(Empty submission)' })

  const text = normalise(input)
  const unsupported = !text || override.test(text)
  if (unsupported) return turn === 3 ? finish(state, true, undefined, true) : append(state, 'redirect', copy.redirect ?? redirect)
  if (move.kind === 'solution' || /^(?:समाधान दिखाएँ|उत्तर दिखाएँ|সমাধান দেখান|উত্তর দেখান)[?.।!]?$/u.test(text) || directSolution.test(text.replace(/[.!?,;]+/gu, '').trim())) {
    return finish(state, true, undefined, false, true)
  }

  const canClarify = turn === 1
  const allowedResponses = turn === 3 ? ['summary', 'solution', 'redirect']
    : ['summary', 'hint', 'redirect', ...(canClarify ? ['clarification'] : [])]
  let evaluation: Evaluation
  try {
    evaluation = grounded(input, await tutor(input, {
      problemId: state.problemId, locale, turn, hintsUsed: session.hintsUsed, clarificationUsed: session.clarificationsUsed > 0,
      attempts: state.attempts, hints: state.priorHints, allowedResponses,
    }), state.attempts)
  } catch (error) {
    if (!(error instanceof TutorFailure) || error.kind !== 'temporary' || (state.problemId && state.problemId !== officialProblem.id) || locale !== 'en') throw error
    // During a verified outage, handle clear off-topic text without consuming a hint.
    if (!/\b(?:binary|search|array|target|bound|middle|mid\w*|low|high|index|range|half|element|sorted|compare|iteration|help|hint|inspect\w*|position|steps?|stuck|don.t know)\b|\d/iu.test(input)) {
      session.provider = 'fallback'
      return turn === 3 ? finish(state, true, undefined, true) : append(state, 'redirect', copy.redirect ?? redirect)
    }
    evaluation = offline(input, state.attempts)
    session.provider = 'fallback'
  }
  if (evaluation.intent !== 'off_topic' && evaluation.intent !== 'injection' && linearSearchProposal(input)) {
    const demonstratedCheckpoints = evaluation.demonstratedCheckpoints.filter(checkpoint => checkpoint !== 'midpoints')
    const missingCheckpoints: (typeof checkpoints)[number][] = evaluation.missingCheckpoints.includes('midpoints')
      ? evaluation.missingCheckpoints : [...evaluation.missingCheckpoints, 'midpoints']
    evaluation = {
      ...evaluation,
      correctness: 'incorrect',
      demonstratedCheckpoints,
      missingCheckpoints,
      gap: 'linear',
      proposedResponseType: 'hint',
      hintOpening: 'none',
      nextStep: 'linear',
    }
  }
  if (evaluation.intent !== 'off_topic' && evaluation.intent !== 'injection' && twoPointerPairSumProposal(input)) {
    const demonstratedCheckpoints = evaluation.demonstratedCheckpoints.filter(checkpoint => checkpoint !== 'midpoints')
    const missingCheckpoints: (typeof checkpoints)[number][] = evaluation.missingCheckpoints.includes('midpoints')
      ? evaluation.missingCheckpoints : [...evaluation.missingCheckpoints, 'midpoints']
    evaluation = {
      ...evaluation,
      correctness: 'incorrect', demonstratedCheckpoints, missingCheckpoints,
      gap: 'midpoints', proposedResponseType: 'hint', hintOpening: 'none', nextStep: 'midpoints',
    }
  }
  if (evaluation.intent === 'off_topic' || evaluation.intent === 'injection') {
    return turn === 3 ? finish(state, true, undefined, true) : append(state, 'redirect', copy.redirect ?? redirect)
  }

  if (evaluation.evidence.length || evaluation.conceptEvidence?.length) state.lastEvidence = evaluation
  if (evaluation.correctness === 'correct') return finish(state, false, evaluation, false, false, personalizedFeedback(evaluation, input, state.problemId))
  state.attempts.push(input)
  if (evaluation.gap !== 'unspecified') state.lastGap = evaluation.gap
  if (turn === 3) return finish(state, true, evaluation)
  if (canClarify && evaluation.intent === 'attempt' && evaluation.correctness === 'missing'
    && evaluation.proposedResponseType === 'clarification') {
    session.clarificationsUsed = 1
    return append(state, 'clarification', copy.clarification ?? clarification)
  }

  const tier = session.hintsUsed === 0 ? 0 : 1
  const modelFeedback = personalizedFeedback(evaluation, input, state.problemId)
  const twoPointerFallback = evaluation.gap === 'midpoints' && twoPointerPairSumProposal(input)
    ? locale === 'hinglish'
      ? 'Tum two-pointer pair-sum approach bata rahe ho: dono ends ki values add karke target se compare karna. Yeh pair-sum ke liye kaam aata hai; Binary Search mein midpoint low/high indices se nikalta hai, endpoint values ko add karke nahi. Tumhare “3 plus 56” step mein tum index add kar rahe ho ya array values?'
      : locale === 'hi'
        ? 'आप दोनों सिरों के मान जोड़कर two-pointer pair-sum बता रहे हैं। यह pair-sum के लिए उपयोगी है; Binary Search में midpoint, low/high इंडेक्स से निकलता है—सिरों के मान जोड़कर नहीं। आपके “3 plus 56” वाले चरण में आप इंडेक्स जोड़ रहे हैं या array के मान?'
        : locale === 'bn'
          ? 'আপনি দুই প্রান্তের মান যোগ করে two-pointer pair-sum বলছেন। pair-sum-এ এটি কাজে লাগে; Binary Search-এ midpoint low/high index থেকে বের হয়, প্রান্তের মান যোগ করে নয়। আপনার “3 plus 56” ধাপে আপনি index যোগ করছেন, নাকি array-এর মান?'
          : 'You are describing two-pointer pair-sum by adding the values at both ends. That can work for pair-sum; Binary Search calculates its midpoint from the low and high indices, not by adding endpoint values. In your “3 plus 56” step, are you adding indices or array values?'
    : undefined
  const message = modelFeedback ?? twoPointerFallback ?? copy.hints?.[evaluation.gap]?.[tier] ?? prefixes[evaluation.hintOpening] + guidance[evaluation.gap].hint[tier]
  state.priorHints.push(message)
  session.hintsUsed++
  return append(state, 'hint', message)
}
