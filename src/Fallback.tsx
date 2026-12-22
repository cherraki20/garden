import { useRef, useEffect } from 'react'
import { images, paper } from './systems/assets'
import { clock, random, smooth } from './systems/director'
import { config, photos, count } from './config/experience'

export function Fallback({ discover }: { discover: (i: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!,
      g = el.getContext('2d')!,
      r = random(742)
    const sample = paper(92, 101)
    sample.drawImage(images[0], 0, 0, 92, 101)
    const pixels = sample.getImageData(0, 0, 92, 101).data
    const lights = Array.from({ length: 490 }, () => [r(), r(), r()])
    // Cache shaded flower heads so Canvas mode can reuse them even on slow devices.
    const heads = config.colors.map((color, k) => {
      const ctx = paper(192, 192)
      ctx.translate(96, 96)
      for (let j = 0; j < 26; j++) {
        const radius = 88 - j * 2.65
        ctx.rotate(2.4 + r() * 0.24)
        const fill = ctx.createRadialGradient(0, 0, 3, 0, 0, radius)
        fill.addColorStop(0, '#240e21')
        fill.addColorStop(0.55, k === 5 ? '#96431c' : '#792341')
        fill.addColorStop(0.95, color)
        fill.addColorStop(1, k === 5 ? '#ffe596' : '#ffd3d5')
        ctx.fillStyle = fill
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.bezierCurveTo(
          -radius,
          -radius * 0.41,
          -radius * 0.53,
          -radius,
          radius * 0.04,
          -radius * 0.99,
        )
        ctx.bezierCurveTo(radius * 0.76, -radius, radius * 0.86, -radius * 0.47, 0, 0)
        ctx.fill()
      }
      return ctx.canvas
    })
    const field = Array.from({ length: 125 }, (_, i) => [
      r(),
      r() * 0.3 + 0.73,
      r() * 0.06 + 0.035,
      i % 5,
      i === 0 ? 32 : 34 + r() * 6,
    ])
    field.push([0.5, 0.98, 0.14, 5, 37])
    let id = 0,
      wind = 0,
      x = 0,
      dx = 0,
      shift = 0,
      run = -1
    function draw() {
      id = requestAnimationFrame(draw)
      const { t } = clock
      if (!t || clock.hidden) return
      if (run !== clock.run) {
        field.length = 126
        run = clock.run
        shift = 0
      }
      if (!clock.paused && !clock.reduced) wind += 0.015
      const w = innerWidth,
        h = innerHeight
      if (el.width !== w || el.height !== h) {
        el.width = w
        el.height = h
      }
      const sky = g.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#09091f')
      sky.addColorStop(0.66, t < 32 ? '#190815' : t < 48 ? '#eb7d74' : '#482757')
      sky.addColorStop(1, '#090517')
      g.fillStyle = sky
      g.fillRect(0, 0, w, h)
      if (t >= 47) {
        g.fillStyle = '#ffe4c6'
        for (const [a, b, s] of lights) {
          g.globalAlpha = 0.53 + 0.44 * Math.sin(wind + s * 20)
          g.fillRect(a * w, b * h, 2 * s, 2 * s)
        }
        g.globalAlpha = 0.9
        g.beginPath()
        g.arc(w * 0.8, h * 0.16, Math.min(w, h) * 0.055, 0, 7)
        g.fill()
        g.globalAlpha = 1
      }
      if (t < 40 || (t >= 60 && t <= 64)) {
        const i = Math.max(0, Math.min(count, Math.floor(((t - 17) / 12) * count) + 1))
        const img = images[i],
          height = Math.min(h * (t >= 60 && w < h ? 0.46 : 0.95), (w * img.height) / img.width),
          width = (height * img.width) / img.height
        const left = w * (t >= 60 && w > h ? 0.28 : 0.5) - width / 2,
          top = h * (t >= 60 && w < h ? 0.24 : 0.5) - height / 2
        if (t < 15) {
          g.font = height / 97 + 'px Mono'
          g.fillStyle = '#fff8f2'
          for (let j = 0; j < 92 * 101; j++) {
            const row = Math.floor(j / 92),
              f = smooth(0, 3, t - row * 0.06)
            const lum = pixels[j * 4 + 1] / 255
            g.globalAlpha = lum * (1 - smooth(13, 15, t))
            g.fillText(
              ' .:x+=%#@'[Math.floor(lum * 8)],
              left + ((j % 92) * width) / 92 + Math.sin(j) * (1 - f) * w,
              top + (row * height) / 101 + Math.cos(j) * (1 - f) * h,
            )
          }
        }
        g.globalAlpha = smooth(13, 15, t)
        g.drawImage(img, left, top, width, height)
        g.globalAlpha = 1
      }
      for (const [x, y, s, k, birth] of field) {
        const f = smooth(birth, birth + 2, t),
          a = ((x + shift + 2) % 1) * w,
          b = y * h,
          siz = s * Math.min(w, h) * f
        if (!f) continue
        g.save()
        g.translate(a, b)
        g.rotate(0.09 * Math.sin(wind + x * 55))
        g.strokeStyle = '#35634b'
        g.lineWidth = 3
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(0, -siz * 2)
        g.stroke()
        g.translate(0, -siz * 2)
        g.fillStyle = '#1e493c'
        g.beginPath()
        g.ellipse(siz * 0.55, siz * 1.25, siz * 0.62, siz * 0.23, -0.63, 0, 7)
        g.fill()
        if (k === 5) {
          g.shadowColor = '#ffcc66'
          g.shadowBlur = 18
        }
        g.rotate(x * 35)
        g.drawImage(heads[k], -siz, -siz, 2 * siz, 2 * siz)
        g.restore()
      }
      if (t > 52 && t < 60) {
        g.font = Math.min(w * 0.32, h * 0.2) + 'px Great'
        g.textAlign = 'center'
        g.fillStyle = '#ffe4c4'
        g.fillText(config.name + ' ♡', w / 2, h * 0.39, w * 0.85)
      }
    }
    el.onpointerdown = (e) => {
      x = e.clientX
      dx = 0
    }
    el.onpointermove = (e) => {
      if (e.buttons && clock.explore) {
        dx = e.clientX - x
        shift += e.movementX / innerWidth
      }
    }
    el.onpointerup = (e) => {
      if (!clock.explore || Math.abs(dx) > 8) return
      const a = e.clientX / innerWidth,
        b = e.clientY / innerHeight
      if (Math.abs(a - 0.5) < 0.09 && b > 0.63) discover(-1)
      else if (b < 0.75) discover(Math.floor(a * photos.length))
      else {
        if (field.length > 145) field.splice(126, 1)
        field.push([(a - shift + 2) % 1, b, 0.078, 1, clock.t - 2])
      }
    }
    draw()
    return () => cancelAnimationFrame(id)
  }, [discover])
  return <canvas ref={ref} />
}
