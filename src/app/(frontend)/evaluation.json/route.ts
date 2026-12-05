import { evaluationManifest } from '@/lib/evaluation/evidence'

export const dynamic = 'force-static'

export function GET() {
  return Response.json(evaluationManifest(), { headers: { 'X-Content-Type-Options': 'nosniff' } })
}
