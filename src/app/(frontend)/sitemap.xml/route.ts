import { production } from '@/lib/evaluation/evidence'

export const dynamic = 'force-static'

export function GET() {
  const pages = ['/', '/technical-showcase']
  const urls = pages.map(page => '<url><loc>' + production + page + '</loc></url>').join('')
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>', {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
