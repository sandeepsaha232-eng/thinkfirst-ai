import { checkOrigin, digest, ownerFromCookie, readOwnedRun, SessionSecurityError } from './http-security.ts'
import { runtimeStore, type RunStore } from './store.ts'
import { geminiTranscriber, TranscriptionFailure, type Transcriber, type TranscriptionOverride } from './transcription.ts'

type TranscriptionServices = { store: RunStore; secret: string; env: NodeJS.ProcessEnv; transcriber: Transcriber }
const namespace = 'thinkfirst:v1:'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const tokenFormat = /^[A-Za-z0-9_-]{43}$/u
const maxAudioBytes = 2_500_000
const transcriptionOverrides = ['auto', 'en', 'hi', 'bn', 'hinglish'] as const

function send(payload: object, status = 200, headers?: HeadersInit) {
  const response = Response.json(payload, { status, headers })
  response.headers.set('Cache-Control', 'no-store, private')
  response.headers.set('Vary', 'Cookie')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  return response
}

function errorResponse(error: string, message: string, status: number, headers?: HeadersInit) {
  return send({ error, message }, status, headers)
}

function validWav(audio: Buffer) {
  if (audio.length < 46 || audio.toString('ascii', 0, 4) !== 'RIFF' || audio.toString('ascii', 8, 12) !== 'WAVE'
    || audio.toString('ascii', 12, 16) !== 'fmt ' || audio.toString('ascii', 36, 40) !== 'data') return false
  const header = new DataView(audio.buffer, audio.byteOffset, 44)
  return header.getUint32(16, true) === 16
    && header.getUint16(20, true) === 1
    && header.getUint16(22, true) === 1
    && header.getUint32(24, true) === 16000
    && header.getUint32(28, true) === 32000
    && header.getUint16(32, true) === 2
    && header.getUint16(34, true) === 16
    && header.getUint32(40, true) === audio.length - 44
    && (audio.length - 44) % 2 === 0
}

export function createTranscriptionHandler(dependency?: Omit<TranscriptionServices, 'transcriber'> & { transcriber?: Transcriber }) {
  return async (request: Request): Promise<Response> => {
    try {
      const env = dependency?.env ?? process.env
      checkOrigin(request, env)
      const sessionId = request.headers.get('x-thinkfirst-session-id')
      const requestId = request.headers.get('x-thinkfirst-request-id')
      const language = request.headers.get('x-thinkfirst-language') ?? 'auto'
      if (typeof sessionId !== 'string' || !tokenFormat.test(sessionId)
        || typeof requestId !== 'string' || !uuid.test(requestId)
        || !transcriptionOverrides.includes(language as TranscriptionOverride)) {
        return errorResponse('invalid', 'The transcription request was invalid.', 400)
      }
      if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'audio/wav') {
        return errorResponse('audio_type', 'Record audio in a supported format and try again.', 415)
      }
      const length = Number(request.headers.get('content-length') ?? 0)
      if (length > maxAudioBytes) {
        return errorResponse('audio_size', 'That recording is too large. Record a shorter answer.', 413)
      }

      const { store, secret } = dependency ?? await runtimeStore(env)
      const owner = ownerFromCookie(request, sessionId, secret)
      const state = readOwnedRun<{ owner: string; session: { status: string } }>(
        await store.get(namespace + 'run:' + sessionId), owner,
      )
      if (state.session.status !== 'active') {
        return errorResponse('completed', 'This run is complete. Start a new run to continue.', 403)
      }
      if (!await store.limit(namespace + 'transcription-limit:' + sessionId, 6, 900)) {
        return errorResponse('rate_limited', 'Too many transcription requests. Wait a little and try again.', 429, { 'Retry-After': '60' })
      }

      const reader = request.body?.getReader()
      if (!reader) return errorResponse('invalid', 'The audio request was empty.', 400)
      const chunks: Uint8Array[] = []
      let size = 0
      try {
        for (;;) {
          const chunk = await reader.read()
          if (chunk.done) break
          size += chunk.value.length
          if (size > maxAudioBytes) {
            void reader.cancel().catch(() => {})
            return errorResponse('audio_size', 'That recording is too large. Record a shorter answer.', 413)
          }
          chunks.push(chunk.value)
        }
      } finally {
        reader.releaseLock()
      }
      const audio = Buffer.concat(chunks.map(chunk => Buffer.from(chunk)), size)
      if (!validWav(audio)) {
        return errorResponse('audio_format', 'The recording format could not be verified. Record again or type your answer.', 415)
      }
      const transcriber = dependency?.transcriber ?? geminiTranscriber(fetch, env)
      return send(await transcriber(audio, language as TranscriptionOverride))
    } catch (error) {
      if (error instanceof SessionSecurityError) return errorResponse(error.code, error.message, error.status)
      if (error instanceof TranscriptionFailure) {
        return errorResponse(
          error.kind === 'configuration' ? 'provider_configuration' : error.kind === 'invalid' ? 'provider_response' : 'unavailable',
          error.kind === 'configuration' ? 'The configured transcription service is unavailable. You can type your answer instead.'
            : error.kind === 'invalid' ? 'The transcription could not be verified. Your recording and attempt are still available.'
              : 'Transcription is temporarily unavailable. Your recording and attempt are still available.',
          503,
        )
      }
      return errorResponse('unavailable', 'Transcription is temporarily unavailable. Your recording and attempt are still available.', 503)
    }
  }
}
