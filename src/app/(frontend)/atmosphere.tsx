'use client'

import { useEffect, useRef } from 'react'

function galaxy(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const points = Array.from({ length: 530 }, (_, i) => ({
    spread: Math.random(), angle: Math.random() * Math.PI * 2, radius: Math.sqrt(Math.random()),
    arm: i % 3, size: Math.random() * 1.5 + .35, warm: i % 5 < 2, jitter: Math.random() - .5,
  }))
  let frame = 0
  let elapsed = 0
  let last = 0
  let active = false
  let pointerX = .5
  let pointerY = .5

  function paint() {
    if (!ctx) return
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    ctx.clearRect(0, 0, w, h)
    const intro = Math.min(1, elapsed / 2.4)
    const ease = 1 - (1 - intro) ** 3
    const rotation = intro * .4 + Math.max(0, elapsed - 2.4) * .055
    const scale = Math.min(w * .54, h * .67)
    const count = w < 650 ? 190 : points.length

    for (let index = 0; index < count; index++) {
      const p = points[index]
      const theta = p.arm * Math.PI * 2 / 3 + p.radius * 5.3 + p.jitter * .7 + rotation
      const x = Math.cos(theta) * p.radius * scale
      const y = Math.sin(theta) * p.radius * scale * .48
      const gx = x * .92 - y * .39
      const gy = x * .39 + y * .92
      ctx.globalAlpha = .4 + p.spread * .58
      ctx.fillStyle = p.warm ? '#ffd29f' : '#a6ddff'
      ctx.beginPath()
      ctx.arc(
        w * .58 + gx * ease + Math.cos(p.angle) * w * p.spread * (1 - ease) + (pointerX - .5) * -12 * p.spread,
        h * .46 + gy * ease + Math.sin(p.angle) * h * p.spread * (1 - ease) + (pointerY - .5) * -9 * p.spread,
        p.size * (p.spread > .92 ? 1.35 : 1), 0, Math.PI * 2,
      )
      ctx.fill()
    }
  }

  function animate(now: number) {
    if (!active) return
    if (!last || now - last >= 32) {
      elapsed += last ? Math.min((now - last) / 1000, .064) : 0
      last = now
      paint()
    }
    frame = requestAnimationFrame(animate)
  }

  paint()
  const observer = new ResizeObserver(paint)
  observer.observe(canvas)
  return {
    setActive(next: boolean) {
      if (next === active) return
      active = next
      last = 0
      if (active) frame = requestAnimationFrame(animate)
      else cancelAnimationFrame(frame)
    },
    setPointer(x: number, y: number) {
      pointerX = x
      pointerY = y
    },
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
    },
  }
}

export default function Atmosphere({ active, quiet }: { active: boolean; quiet: boolean }) {
  const ink = useRef<HTMLCanvasElement>(null)
  const stars = useRef<HTMLCanvasElement>(null)
  const controller = useRef<ReturnType<typeof galaxy>>(undefined)

  useEffect(() => {
    if (!stars.current) return
    controller.current = galaxy(stars.current)
    return () => controller.current?.destroy()
  }, [])

  useEffect(() => controller.current?.setActive(active), [active])

  useEffect(() => {
    if (!active) return
    const move = (event: PointerEvent) => controller.current?.setPointer(event.clientX / window.innerWidth, event.clientY / window.innerHeight)
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [active])

  useEffect(() => {
    if (!active) return
    let cancelled = false
    let stop: (() => void) | undefined
    const source = '/thinkfirst-fluid.mjs'
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ source).then(({ fluidSimulation }) => {
      if (!cancelled && ink.current) stop = fluidSimulation(ink.current)
    }).catch(() => {})
    return () => {
      cancelled = true
      stop?.()
    }
  }, [active])

  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
    <canvas ref={ink} className={quiet ? 'absolute inset-0 size-full opacity-[0.08]' : 'absolute inset-0 size-full opacity-[0.16]'} />
    <canvas ref={stars} data-atmosphere={quiet ? 'lab' : 'home'} data-animation={active ? 'running' : 'paused'} className={quiet ? 'absolute inset-0 size-full opacity-55' : 'absolute inset-0 size-full opacity-95'} />
  </div>
}
