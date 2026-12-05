import type { Metadata } from 'next'
import { description, production } from '@/lib/evaluation/evidence'
import ThinkFirst from './think-first'

export const metadata: Metadata = {
  title: 'ThinkFirst AI — Teach, Don’t Tell',
  description,
  alternates: { canonical: production },
  openGraph: { type: 'website', title: 'ThinkFirst AI — Teach, Don’t Tell', description, url: production },
}

export default function HomePage() {
  return <ThinkFirst arena={process.env.THINKFIRST_DISABLE_PRACTICE !== '1'} />
}
