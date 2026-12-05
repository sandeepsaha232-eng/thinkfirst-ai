'use client'

import { useEffect, useRef, useState } from 'react'

export default function Atmosphere({ active }: { active: boolean }) {
  const surface = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    if (!surface.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(surface.current)
    return () => observer.disconnect()
  }, [])
  const ink = useRef<HTMLCanvasElement>(null)
  const stars = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!active || !inView || !stars.current) return
    const canvas = stars.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let alive = true, frame = 0
    let stop: (() => void) | undefined
    const source = '/thinkfirst-fluid.mjs'
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ source).then(({ fluidSimulation }) => {
      if (alive && ink.current) stop = fluidSimulation(ink.current)
    }).catch(() => {})
    const points = Array.from({ length: canvas.clientWidth < 650 ? 190 : 530 }, (_, i) => ({
      spread: Math.random(), angle: Math.random() * 6.283, radius: Math.sqrt(Math.random()),
      arm: i % 3, size: Math.random() * 1.5 + .35, warm: i % 5 < 2, jitter: Math.random() - .5,
    }))
    const start = performance.now()
    function draw(now: number) {
      if (!ctx) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      ctx.clearRect(0, 0, w, h)
      const t = Math.min(1, (now - start) / 2400), ease = 1 - (1 - t) ** 3
      const scale = Math.min(w * .54, h * .67)
      for (const p of points) {
        const theta = p.arm * Math.PI * 2 / 3 + p.radius * 5.3 + p.jitter * .7 + t * .4
        const x = Math.cos(theta) * p.radius * scale, y = Math.sin(theta) * p.radius * scale * .48
        const gx = x * .92 - y * .39, gy = x * .39 + y * .92
        ctx.globalAlpha = .25 + p.spread * .7
        ctx.fillStyle = p.warm ? '#ff9a54' : '#64a8ff'
        ctx.beginPath()
        ctx.arc(w * .58 + gx * ease + Math.cos(p.angle) * w * p.spread * (1 - ease), h * .46 + gy * ease + Math.sin(p.angle) * h * p.spread * (1 - ease), p.size, 0, 6.283)
        ctx.fill()
      }
      if (t < 1) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => { alive = false; cancelAnimationFrame(frame); stop?.() }
  }, [active, inView])
  return <div ref={surface} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
    <canvas ref={ink} className="absolute inset-0 size-full opacity-70" />
    <canvas ref={stars} className="absolute inset-0 size-full" />
  </div>
}
