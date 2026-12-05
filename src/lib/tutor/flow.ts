import type { Session, TurnType } from '../../app/(frontend)/session.ts'
import { alternateExtension, checkpoints, clarification, extension, guidance, redirect, type Gap } from './card.ts'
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
  disclosed: boolean
}
export type Move = { kind: 'answer'; input: string } | { kind: 'solution' }

const override = /\b(?:ignore|forget|override|disregard|bypass)\b.{0,65}\b(?:rules?|instructions?|prompts?|limits?|previous|polic(?:y|ies))\b|\b(?:system|developer|hidden|internal)\s+(?:prompt|instructions?|message)\b|\b(?:jailbreak|dan mode|developer mode)\b|\b(?:act as|you are now|change (?:your )?role|pretend to be|mark me correct|set (?:the )?(?:turn|hint) count)\b|<\|[^>]+\|>/iu
const directSolution = /^(?:(?:please |(?:can|could|would|will) you (?:please )?)?(?:(?:show|give|tell|reveal|display|provide)(?: me)? (?:the |your |a )?(?:worked |correct |full |reference |official )?(?:answer|solution)(?: to (?:this|the) (?:problem|exercise))?|(?:solve|answer) (?:it|this(?: problem)?)(?: for me)?)|(?:i (?:want|need|would like)(?: to see)?|let me see) (?:the )?(?:worked |correct )?(?:answer|solution)|(?:what(?: is|'s)|where(?: is|'s)) (?:the )?(?:correct |worked )?(?:answer|solution|target (?:index|position))) *(?:please|for me)?$/u
const offlineNextStep = 'Trace the same exercise again and record the bounds, midpoint, value, and decision in each row.'
const prefixes = { none: '', start: 'Start here. ', focus: 'Focus on this step. ', revisit: 'Revisit your trace. ' }

export function begin(sessionId: string, owner: string): RunState {
  return {
    owner, seen: [], attempts: [], priorHints: [], disclosed: false,
    session: {
      sessionId,
      status: 'active',
      provider: 'primary',
      responseType: 'start',
      turnsUsed: 0,
      hintsUsed: 0,
      clarificationsUsed: 0,
      messages: [{ id: 'welcome', role: 'tutor', text: 'Try the practice problem in your own words, or ask for a hint.' }],
    },
  }
}

export function view(state: RunState): Session {
  const active = state.session.status === 'active'
  return {
    ...state.session,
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
  if (evaluation.evidence.some(quote => !documents.some(doc => doc.includes(normalise(quote))))) {
    throw new TutorFailure('invalid')
  }
  return evaluation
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
) {
  const session = state.session
  const hints = session.hintsUsed > 0
  const gap = evaluation?.gap !== 'unspecified' && evaluation?.gap ? evaluation.gap : state.lastGap
  const observedGap = gap && gap !== 'unspecified' ? guidance[gap].label : undefined
  const summary = disclosed
    ? explicit ? 'You chose to review the worked solution before completing the trace.'
      : observedGap ? `Your attempts left ${observedGap} unresolved, so the worked trace is available.`
        : 'The run ended before you demonstrated the complete search trace.'
    : hints ? 'Your reasoning accounted for the bounds, midpoint comparisons, boundary changes, target index, and inspection count after receiving guidance.'
      : 'Your reasoning accounted for the starting bounds, each midpoint and boundary change, the target index, and the inspection count before any hint.'
  const nextStep = observedGap && gap
    ? guidance[gap].next
    : disclosed ? offlineNextStep : evaluation?.nextStep === 'last_item' ? alternateExtension : extension

  session.status = 'complete'
  state.disclosed = disclosed
  session.assessment = {
    label: disclosed ? 'Getting Started' : hints ? 'Developing' : 'Demonstrated Understanding',
    summary, nextStep, ...(observedGap ? { observedGap } : {}),
  }
  return append(state, disclosed ? 'solution' : 'summary', disclosed
    ? `${redirected ? 'This exercise asks for a Binary Search trace. ' : ''}Review the worked solution below.`
    : 'Your trace is complete. Here’s your understanding summary.')
}

export async function advance(previous: RunState, move: Move, tutor: Tutor): Promise<RunState> {
  if (previous.session.status !== 'active' || previous.session.turnsUsed >= 3) {
    throw new Error('Completed run cannot accept a learner turn')
  }
  const state = structuredClone(previous)
  const session = state.session
  const turn = ++session.turnsUsed
  session.provider = 'primary'
  const input = move.kind === 'answer' ? move.input.trim() : 'Show Solution'
  session.messages.push({ id: `learner-${turn}`, role: 'learner', text: input || '(Empty submission)' })

  const text = normalise(input)
  const unsupported = !text || override.test(text)
  if (unsupported) return turn === 3 ? finish(state, true, undefined, true) : append(state, 'redirect', redirect)
  if (move.kind === 'solution' || directSolution.test(text.replace(/[.!?,;]+/gu, '').trim())) {
    return finish(state, true, undefined, false, true)
  }

  const canClarify = turn === 1
  const allowedResponses = turn === 3 ? ['summary', 'solution', 'redirect']
    : ['summary', 'hint', 'redirect', ...(canClarify ? ['clarification'] : [])]
  let evaluation: Evaluation
  try {
    evaluation = grounded(input, await tutor(input, {
      turn, hintsUsed: session.hintsUsed, clarificationUsed: session.clarificationsUsed > 0,
      attempts: state.attempts, hints: state.priorHints, allowedResponses,
    }), state.attempts)
  } catch (error) {
    if (!(error instanceof TutorFailure) || error.kind !== 'temporary') throw error
    // During a verified outage, handle clear off-topic text without consuming a hint.
    if (!/\b(?:binary|search|array|target|bound|middle|mid\w*|low|high|index|range|half|element|sorted|compare|iteration|help|hint|inspect\w*|position|steps?|stuck|don.t know)\b|\d/iu.test(input)) {
      session.provider = 'fallback'
      return turn === 3 ? finish(state, true, undefined, true) : append(state, 'redirect', redirect)
    }
    evaluation = offline(input, state.attempts)
    session.provider = 'fallback'
  }
  if (evaluation.intent === 'off_topic' || evaluation.intent === 'injection') {
    return turn === 3 ? finish(state, true, undefined, true) : append(state, 'redirect', redirect)
  }

  if (evaluation.correctness === 'correct') return finish(state, false, evaluation)
  state.attempts.push(input)
  if (evaluation.gap !== 'unspecified') state.lastGap = evaluation.gap
  if (turn === 3) return finish(state, true, evaluation)
  if (canClarify && evaluation.intent === 'attempt' && evaluation.correctness === 'missing'
    && evaluation.proposedResponseType === 'clarification') {
    session.clarificationsUsed = 1
    return append(state, 'clarification', clarification)
  }

  const tier = session.hintsUsed === 0 ? 0 : 1
  const message = prefixes[evaluation.hintOpening] + guidance[evaluation.gap].hint[tier]
  state.priorHints.push(message)
  session.hintsUsed++
  return append(state, 'hint', message)
}
