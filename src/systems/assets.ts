import { photos } from '../config/experience'
import { level } from './director'

export function paper(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', { willReadFrequently: true })!
}
function load(i: number) {
  const img = new Image()
  img.src = '/photos/' + photos[i].file
  return img
    .decode()
    .then(() => {
      const turn = photos[i].turn ?? 0
      const scale = Math.min(1, [960, 1440, 2048][level] / Math.max(img.width, img.height))
      const w = Math.round(img.width * scale),
        h = Math.round(img.height * scale)
      const ctx = turn % 2 ? paper(h, w) : paper(w, h)
      ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2)
      ctx.rotate((turn * Math.PI) / 2)
      ctx.drawImage(img, -w / 2, -h / 2, w, h)
      return ctx.canvas
    })
    .catch(() => null)
}
export const images: HTMLCanvasElement[] = []
export const preloaded = (async () => {
  const first = await load(0)
  const rest = await Promise.all(photos.slice(1).map((_, i) => load(i + 1)))
  const available = [first, ...rest]
  const backup = available.find((x) => x)
  if (!backup) {
    const ctx = paper(500, 800)
    ctx.font = '240px serif'
    ctx.fillStyle = '#ffbfdb'
    ctx.fillText('♡', 130, 450)
    images.push(...photos.map(() => ctx.canvas))
  } else images.push(...available.map((x) => x || backup))
  await Promise.all(
    ['Great', 'Mono'].map((face) => document.fonts.load('40px ' + face).catch(() => [])),
  )
})()
