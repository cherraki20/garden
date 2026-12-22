import { useEffect, useRef } from 'react'
import { clock, random } from './systems/director'

export function Dust() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!,
      g = c.getContext('2d')!,
      r = random(763)
    const dots = Array.from({ length: 160 }, () => [r(), r(), r(), r()])
    let id = 0,
      time = 0,
      last = 0
    function draw(now: number) {
      id = requestAnimationFrame(draw)
      if (now - last < 32 || clock.hidden) return
      if (!clock.reduced && (!clock.paused || !clock.t)) time += Math.min(50, now - last) * 0.001
      last = now
      const w = c.clientWidth,
        h = c.clientHeight
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
      g.clearRect(0, 0, w, h)
      if (clock.t > 32) return
      for (const [x, y, d, a] of dots.slice(0, Math.min(dots.length, Math.round(w * 0.18)))) {
        const u = x * w + 12 * Math.sin(a * 63 + time * 0.31),
          v = ((y + 1 - ((time * 0.005 * (d + 0.25)) % 1)) % 1) * h
        g.globalAlpha = (0.56 + 0.41 * Math.sin(a * 74 + time * (0.45 + d))) * (clock.t > 1 ? 0.4 : 1)
        const size = 0.38 + 1.5 * d ** 4
        g.fillStyle = a > 0.32 ? '#ffe0a9' : '#ff98bc'
        g.shadowColor = a > 0.32 ? '#ffa952' : '#ff4589'
        g.shadowBlur = size * 5
        g.beginPath()
        g.arc(u, v, size, 0, 7)
        g.fill()
        if (d > 0.94) {
          g.fillRect(u - 0.35, v - 5, 0.7, 10)
          g.fillRect(u - 4, v - 0.35, 8, 0.7)
        }
      }
    }
    draw(performance.now())
    return () => cancelAnimationFrame(id)
  }, [])
  return <canvas className="dust" ref={ref} />
}
