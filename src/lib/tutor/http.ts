import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { reference } from './reference.ts'
import { findProblem, officialProblem } from './problems.ts'
import { isLocale } from './tutor-copy.ts'
import { advance, begin, view, type Move, type RunState } from './flow.ts'
import { gemini, isRecord, TutorFailure, type Tutor } from './provider.ts'
import { runtimeStore, type RunStore } from './store.ts'

type Endpoint = 'start' | 'message' | 'solution'
type Services = { store: RunStore; secret: string; tutor: Tutor; env: NodeJS.ProcessEnv }
const namespace = 'thinkfirst:v1:'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const tokenFormat = /^[A-Za-z0-9_-]{43}$/u
const lifetime = 1800
const maxBytes = 14000

class RequestError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

const conflict = () => new RequestError(409, 'conflict', 'Your run changed while the tutor was responding. Try again.')
const expired = () => new RequestError(410, 'expired', 'This run has expired. Start a new run.')
const invalid = () => new RequestError(400, 'invalid', 'The tutoring request was invalid.')
const throttle = () => new RequestError(429, 'rate_limited', 'Too many requests. Wait a moment and try again.')
const digest = (secret: string, label: string) => createHmac('sha256', secret).update(label).digest('base64url')

function send(payload: object, status = 200, headers?: HeadersInit) {
  const response = Response.json(payload, { status, headers })
  response.headers.set('Cache-Control', 'no-store, private')
  response.headers.set('Vary', 'Cookie')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  return response
}

function snapshot(state: RunState, cookie?: string) {
  const replay = state.disclosed ? reference(state.problemId) : null
  const steps = replay?.steps ?? null
  return send({ session: view(state), authorized: state.disclosed, steps, solution: steps, conclusion: replay?.conclusion }, 200,
    cookie ? { 'Set-Cookie': cookie } : undefined)
}

async function bodyOf(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError(415, 'content_type', 'Send the tutoring request as JSON.')
  }
  if (!request.body || Number(request.headers.get('content-length')) > maxBytes) throw invalid()
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let raw = ''
  let size = 0
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.length
      if (size > maxBytes) {
        void reader.cancel().catch(() => {})
        throw invalid()
      }
      raw += decoder.decode(chunk.value, { stream: true })
    }
    const json: unknown = JSON.parse(raw + decoder.decode())
    if (!isRecord(json)) throw invalid()
    return json
  } catch {
    throw invalid()
  } finally {
    reader.releaseLock()
  }
}

function checkOrigin(request: Request, env: NodeJS.ProcessEnv) {
  const origin = request.headers.get('origin')
  const url = new URL(request.url)
  const origins = [url.origin, env.FIGMA_PUBLIC_URL, env.TUTOR_PUBLIC_ORIGIN,
    env.VERCEL_URL && `https://${env.VERCEL_URL}`]
  if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && !origins.includes(origin))) {
    throw new RequestError(403, 'origin', 'This request must come from the tutoring site.')
  }
}

function cookieName(sessionId: string) {
  return `tf_run_${sessionId}`
}

function ownerFromCookie(request: Request, sessionId: string, secret: string) {
  const prefix = cookieName(sessionId) + '='
  const raw = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length)
  if (!raw || !tokenFormat.test(raw)) throw expired()
  return digest(secret, 'owner:' + raw)
}

function readRun(record: string | null, owner: string): RunState {
  if (!record) throw expired()
  const state = JSON.parse(record) as RunState
  if (!tokenFormat.test(state.owner) || !timingSafeEqual(Buffer.from(state.owner), Buffer.from(owner))) throw expired()
  return state
}

function safeInput(text: string) {
  return text.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu, '[email removed]')
    .replace(/(?<!\d)(?:\+\d{1,3}[ -](?:\d[ -]?){9,13}\d|\d{10,15})(?!\d)/gu, '[phone removed]')
}

async function start(request: Request, body: Record<string, unknown>, requestId: string, services: Services) {
  const problem = findProblem(body.problemId)
  const locale = body.locale ?? 'en'
  if (!problem || !isLocale(locale) || Object.keys(body).some(key => !['requestId', 'problemId', 'locale'].includes(key))) throw invalid()
  if (problem.id !== officialProblem.id && services.env.THINKFIRST_DISABLE_PRACTICE === '1') throw invalid()
  const { store, env, secret } = services
  const sessionId = digest(secret, 'run:' + requestId)
  const cookieToken = digest(secret, 'cookie:' + requestId)
  const owner = digest(secret, 'owner:' + cookieToken)
  const key = namespace + 'run:' + sessionId
  const existing = await store.get(key)
  const state = existing ? readRun(existing, owner) : begin(sessionId, owner, problem.id, locale)
  if (existing && ((state.problemId ?? officialProblem.id) !== problem.id || (state.locale ?? 'en') !== locale)) throw conflict()
  if (!existing) {
    const edgeIp = (env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') : null)?.split(',')[0].trim()
    const bucket = digest(secret, 'start:' + (edgeIp || 'shared'))
    if (!await store.limit(namespace + bucket, edgeIp ? 20 : 90, 60)) throw throttle()
    if (!await store.create(key, JSON.stringify(state), lifetime)) {
      const latest = readRun(await store.get(key), owner)
      if ((latest.problemId ?? officialProblem.id) !== problem.id || (latest.locale ?? 'en') !== locale) throw conflict()
      return snapshot(latest, sessionCookie(request, env, sessionId, cookieToken))
    }
  }
  return snapshot(state, sessionCookie(request, env, sessionId, cookieToken))
}

function sessionCookie(request: Request, env: NodeJS.ProcessEnv, id: string, value: string) {
  const secure = env.NODE_ENV === 'production' || new URL(request.url).protocol === 'https:'
  return `${cookieName(id)}=${value}; Path=/api/session; Max-Age=${lifetime}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`
}

async function submit(request: Request, body: Record<string, unknown>, requestId: string, endpoint: Endpoint, services: Services) {
  const sessionId = body.sessionId
  if (typeof sessionId !== 'string' || !tokenFormat.test(sessionId)) throw invalid()
  let move: Move
  if (endpoint === 'solution') {
    if (Object.keys(body).length !== 2) throw invalid()
    move = { kind: 'solution' }
  } else {
    if (body.action !== 'answer' || typeof body.learnerMessage !== 'string'
      || body.learnerMessage.length > 2000 || Object.keys(body).length !== 4) throw invalid()
    move = { kind: 'answer', input: safeInput(body.learnerMessage) }
  }

  const { store, secret, tutor } = services
  const owner = ownerFromCookie(request, sessionId, secret)
  const key = namespace + 'run:' + sessionId
  const record = await store.get(key)
  const state = readRun(record, owner)
  const fingerprint = digest(secret, JSON.stringify([endpoint, body.learnerMessage]))
  const seen = state.seen.find(item => item.id === requestId)
  if (seen) {
    if (seen.fingerprint !== fingerprint) throw conflict()
    return snapshot(state)
  }
  if (state.session.status === 'complete') {
    if (move.kind === 'solution' && state.disclosed) return snapshot(state)
    throw new RequestError(403, 'completed', 'This run is complete. Start a new run to continue.')
  }
  const lease = namespace + 'lease:{' + key + '}'
  const leaseToken = randomUUID()
  if (!await store.reserve(key, record!, lease, leaseToken, 30)) {
    const latest = readRun(await store.get(key), owner)
    if (latest.seen.some(item => item.id === requestId && item.fingerprint === fingerprint)) return snapshot(latest)
    throw conflict()
  }
  try {
    if (!await store.limit(namespace + 'run-limit:' + sessionId, 8, 60)) throw throttle()
    const updated = await advance(state, move, async (input, context) => {
      if (!await store.limit(namespace + 'tutor-limit', 120, 60)) throw throttle()
      return tutor(input, context)
    })
    updated.seen.push({ id: requestId, fingerprint })
    if (await store.replace(key, record!, JSON.stringify(updated))) return snapshot(updated)
    const latest = readRun(await store.get(key), owner)
    if (latest.seen.some(item => item.id === requestId && item.fingerprint === fingerprint)) return snapshot(latest)
    throw conflict()
  } finally {
    // A timed lease still releases automatically if the storage service is temporarily unavailable.
    await store.release(lease, leaseToken).catch(() => {})
  }
}

export function createHandler(endpoint: Endpoint, dependency?: Services) {
  return async (request: Request): Promise<Response> => {
    try {
      const env = dependency?.env ?? process.env
      checkOrigin(request, env)
      const body = await bodyOf(request)
      if (typeof body.requestId !== 'string' || !uuid.test(body.requestId)) throw invalid()
      const requestId = body.requestId.toLowerCase()
      const services = dependency ?? { ...await runtimeStore(env), tutor: gemini(fetch, env), env }
      return endpoint === 'start' ? await start(request, body, requestId, services)
        : await submit(request, body, requestId, endpoint, services)
    } catch (error) {
      if (error instanceof RequestError) return send({ error: error.code, message: error.message }, error.status,
        error.status === 429 ? { 'Retry-After': '60' } : undefined)
      const configuration = error instanceof TutorFailure && error.kind === 'configuration'
      const invalidReply = error instanceof TutorFailure && error.kind === 'invalid'
      return send({ error: configuration ? 'provider_configuration' : invalidReply ? 'provider_response' : 'unavailable',
        providerReason: configuration ? error.reason : undefined,
        message: configuration ? 'The Gemini connection is unavailable. Try again once it has been restored.'
          : 'The tutor could not process the request. Try again.' }, 503)
    }
  }
}
