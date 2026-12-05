import type { CSSProperties } from 'react'

const bubbles = [
  [4, 18, 88, 17, -5], [11, 68, 30, 15, -2], [23, 77, 108, 23, -9],
  [32, 31, 35, 18, -11], [47, 92, 54, 19, -4], [52, 8, 86, 21, -6],
  [54, 62, 30, 17, -14], [60, 35, 140, 26, -12], [64, 80, 52, 21, -11],
  [71, 8, 47, 16, -3], [77, 49, 185, 29, -10], [83, 74, 78, 20, -5],
  [89, 23, 121, 24, -13], [95, 62, 45, 20, -14], [97, 94, 96, 22, -7],
]

export default function BubbleField({ active, quiet = false }: { active: boolean; quiet?: boolean }) {
  return <div aria-hidden="true" className={`thinkfirst-bubbles pointer-events-none absolute inset-0 -z-10 overflow-hidden ${quiet ? 'opacity-45' : 'opacity-90'}`} data-motion={active ? 'on' : 'off'}>
    {bubbles.map(([left, top, size, duration, delay], index) => (
      <span key={left} className="thinkfirst-bubble absolute block rounded-full" data-warm={index % 3 === 0 ? '' : undefined} style={{
        '--bubble-left': `${left}%`, '--bubble-top': `${top}%`, '--bubble-size': `${size}px`,
        '--bubble-duration': `${duration}s`, '--bubble-delay': `${delay}s`,
      } as CSSProperties} />
    ))}
  </div>
}
