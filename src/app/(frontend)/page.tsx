import type { Metadata } from 'next'
import ThinkFirst from './think-first'

export const metadata: Metadata = {
  title: 'ThinkFirst AI — Teach, Don’t Tell',
  description: 'Practice Binary Search with a tutor that asks you to think first.',
}

export default function HomePage() {
  return <ThinkFirst arena={process.env.THINKFIRST_DISABLE_PRACTICE !== '1'} />
}
