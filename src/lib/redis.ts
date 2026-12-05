import { Redis } from '@upstash/redis'

export function createRedis(url: string, token: string) {
  if (typeof window !== 'undefined') throw new Error('Redis is server-only')

  return new Redis({
    url,
    token,
    // The session store compares the exact JSON bytes in a Redis script.
    automaticDeserialization: false,
    responseEncoding: false,
    cache: 'no-store',
    retry: false,
    signal: () => AbortSignal.timeout(2500),
    enableTelemetry: false,
  })
}
