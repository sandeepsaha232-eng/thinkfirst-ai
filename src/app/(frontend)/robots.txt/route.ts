import { allowIndexing, production } from '@/lib/evaluation/evidence'

export const dynamic = 'force-static'

export function GET() {
  const rules = allowIndexing()
    ? 'Allow: /\nDisallow: /api/\nDisallow: /admin/\nSitemap: ' + production + '/sitemap.xml\n'
    : 'Disallow: /\n'
  return new Response('User-agent: *\n' + rules, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
