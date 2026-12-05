import { createHmac, timingSafeEqual } from 'node:crypto'

const tokenFormat = /^[A-Za-z0-9_-]{43}$/u

export class SessionSecurityError extends Error {
  readonly status: 403 | 410
  readonly code: 'origin' | 'expired'
  constructor(
    status: 403 | 410,
    code: 'origin' | 'expired',
    message: string,
  ) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const digest = (secret: string, label: string) => createHmac('sha256', secret).update(label).digest('base64url')

export function checkOrigin(request: Request, env: NodeJS.ProcessEnv) {
  const origin = request.headers.get('origin')
  const url = new URL(request.url)
  const host = request.headers.get('host')
  const localDevelopmentOrigin = env.NODE_ENV === 'development'
    && host && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/u.test(host)
    ? `${url.protocol}//${host}` : undefined
  const origins = [url.origin, localDevelopmentOrigin, env.FIGMA_PUBLIC_URL, env.TUTOR_PUBLIC_ORIGIN,
    env.VERCEL_URL && `https://${env.VERCEL_URL}`]
  if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && !origins.includes(origin))) {
    throw new SessionSecurityError(403, 'origin', 'This request must come from the tutoring site.')
  }
}

function cookieName(sessionId: string) {
  return `tf_run_${sessionId}`
}

export function ownerFromCookie(request: Request, sessionId: string, secret: string) {
  const prefix = cookieName(sessionId) + '='
  const raw = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length)
  if (!raw || !tokenFormat.test(raw)) {
    throw new SessionSecurityError(410, 'expired', 'This run has expired. Start a new run.')
  }
  return digest(secret, 'owner:' + raw)
}

export function readOwnedRun<T extends { owner: string }>(record: string | null, owner: string): T {
  if (!record) throw new SessionSecurityError(410, 'expired', 'This run has expired. Start a new run.')
  const parsed: unknown = JSON.parse(record)
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)
    || !('owner' in parsed) || typeof parsed.owner !== 'string'
    || !tokenFormat.test(parsed.owner) || !timingSafeEqual(Buffer.from(parsed.owner), Buffer.from(owner))) {
    throw new SessionSecurityError(410, 'expired', 'This run has expired. Start a new run.')
  }
  return parsed as T
}
