import { diagnosticConcepts, findProblem, type DiagnosticId, type DiagnosticStatus, type ProblemId } from '../../lib/tutor/problems.ts'
import type { Locale } from '../../lib/tutor/tutor-copy.ts'

export const readings = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const
export const target = 31
export const assessments = ['Demonstrated Understanding', 'Developing', 'Getting Started'] as const
export type TurnType = 'start' | 'hint' | 'clarification' | 'redirect' | 'summary' | 'solution'
export type Pointers = { low: number; mid: number; high: number }
export type Step = Pointers & { explanation: string }
export type Session = {
  sessionId: string
  problemId?: ProblemId
  locale?: Locale
  status: 'active' | 'complete' | 'redirect'
  provider: 'primary' | 'fallback'
  responseType: TurnType
  turnsUsed: number
  hintsUsed: number
  hintLimit: number
  clarificationsUsed: number
  allowed: { answer: boolean; solution: boolean }
  messages: { id: string; role: 'learner' | 'tutor'; text: string; type?: TurnType }[]
  assessment?: { label: typeof assessments[number]; summary: string; nextStep: string; observedGap?: string; diagnostic?: { id: DiagnosticId; status: DiagnosticStatus }[]; nextProblemId?: ProblemId }
}
export class SessionError extends Error {
  constructor(message: string, public kind: 'error' | 'redirect' | 'unavailable' = 'error') { super(message) }
}
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const count = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
const responseType = (v: unknown) => ['start', 'hint', 'clarification', 'redirect', 'summary', 'solution'].some(type => type === v)
const pointers = (v: unknown, max: number): v is Pointers => object(v) && count(v.low, max) && count(v.mid, max) && count(v.high, max) && v.low <= v.mid && v.mid <= v.high
const diagnostic = (v: unknown) => Array.isArray(v) && v.length <= diagnosticConcepts.length && v.every(item => object(item) && diagnosticConcepts.some(([id]) => id === item.id) && ['demonstrated', 'needs-practice', 'insufficient'].includes(String(item.status)))
function isSession(v: unknown): v is Session {
  return object(v) && text(v.sessionId) && ['active', 'complete', 'redirect'].includes(String(v.status))
    && ['primary', 'fallback'].includes(String(v.provider))
    && (v.problemId === undefined || !!findProblem(v.problemId))
    && (v.locale === undefined || ['en', 'hi', 'bn'].includes(String(v.locale)))
    && responseType(v.responseType)
    && count(v.turnsUsed, 3) && count(v.hintsUsed, 2) && count(v.hintLimit, 2) && v.hintsUsed <= v.hintLimit && count(v.clarificationsUsed, 1)
    && object(v.allowed) && typeof v.allowed.answer === 'boolean' && typeof v.allowed.solution === 'boolean'
    && Array.isArray(v.messages) && v.messages.every(m => object(m) && text(m.id) && (m.role === 'tutor' || m.role === 'learner') && text(m.text) && (m.type === undefined || responseType(m.type)))
    && (v.assessment === undefined || (object(v.assessment) && assessments.some(label => label === (v.assessment as Record<string, unknown>).label) && text(v.assessment.summary) && text(v.assessment.nextStep) && (v.assessment.observedGap === undefined || text(v.assessment.observedGap))
      && (v.assessment.diagnostic === undefined || diagnostic(v.assessment.diagnostic))
      && (v.assessment.nextProblemId === undefined || !!findProblem(v.assessment.nextProblemId))))
}
export async function post(endpoint: 'start' | 'message' | 'solution', body: object, signal: AbortSignal) {
  const response = await fetch(`/api/session/${endpoint}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body), redirect: 'manual', cache: 'no-store', signal,
  })
  if (response.type === 'opaqueredirect' || [401, 410].includes(response.status)) {
    throw new SessionError('This session is no longer available. Start a new run to continue.', 'redirect')
  }
  if (response.status === 503) {
    const issue: unknown = await response.json().catch(() => null)
    if (object(issue) && issue.error === 'provider_configuration') {
      const detail = issue.providerReason === 'missing' ? 'The deployment is missing a valid Gemini key or model setting.'
        : issue.providerReason === 'request' ? 'Gemini rejected the request configuration.'
          : issue.providerReason === 'access' ? 'The configured Gemini key or model is unavailable to this deployment.'
            : 'Gemini could not accept the request.'
      throw new SessionError(detail + ' Your turn is still available.', 'unavailable')
    }
    if (object(issue) && issue.error === 'provider_response') {
      throw new SessionError('Gemini returned a reply the tutor could not verify. Your turn is still available. Try again.', 'unavailable')
    }
  }
  if ([404, 501, 502, 503, 504].includes(response.status)) throw new SessionError('The tutoring service is unavailable right now. Try again shortly.', 'unavailable')
  if (response.status === 403) throw new SessionError('The tutor hasn’t authorised that action yet.')
  if (response.status === 409) throw new SessionError('A submission changed the run while this request was pending. Try again.')
  if (response.status === 429) throw new SessionError('Too many requests. Wait a minute and try again.')
  if (!response.ok) throw new SessionError('The request didn’t complete. Please try again.')
  const data: unknown = await response.json().catch(() => null)
  if (!object(data) || !isSession(data.session)) throw new SessionError('The tutoring service returned an unexpected response.')
  let steps: Step[] | undefined
  const values = findProblem(data.session.problemId ?? 'binary-search')?.values ?? readings
  if (data.authorized === true && data.session.status === 'complete' && data.session.responseType === 'solution') {
    if (!Array.isArray(data.steps) || data.steps.length > values.length || (!data.steps.length && values.length > 0)
      || !data.steps.every(s => object(s) && text(s.explanation) && pointers(s, values.length - 1))) {
      throw new SessionError('The worked solution could not be loaded. Please try again.')
    }
    steps = data.steps as Step[]
  }
  return { session: data.session, steps, conclusion: steps && text(data.conclusion) ? data.conclusion : undefined }
}
