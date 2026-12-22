import gsap from 'gsap'
import { config, count, type Quality } from '../config/experience'
export const smooth = (a: number, b: number, t: number) => {
  const f = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return f * f * (3 - 2 * f)
}
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const quality: Quality =
  config.quality === 'auto'
    ? navigator.hardwareConcurrency <= 4
      ? 'low'
      : matchMedia('(pointer:coarse)').matches
        ? 'medium'
        : 'high'
    : config.quality
export const level = ['low', 'medium', 'high'].indexOf(quality)
export const clock = {
  t: 0,
  wind: 0,
  paused: true,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  explore: false,
  hidden: false,
  run: 0,
}
export const chapters: Record<string, number> = {
  Intro: 0,
  Scattered: 1.7,
  Partial: 5.8,
  Portrait: 10,
  Color: 14.6,
  Photo: 16,
  Memories: 18,
  Seeds: 30,
  Stem: 32.9,
  Bud: 34,
  Opening: 34.85,
  Rose: 36.5,
  Frame: 38.5,
  Garden: 42,
  Sunset: 46,
  Night: 51,
  Writing: 54,
  Name: 57,
  Letter: 62,
  Explore: 65,
}
const ends = [13, 17, 29, 32, 39, 46, 51, 60, 64]
const durations = Object.values(config.timing).map((v, i) => (i === 2 ? v * count : v))
export function secondsFor(beat: number) {
  let elapsed = 0
  for (const [i, end] of ends.entries()) {
    const from = ends[i - 1] ?? 0
    if (beat < end) return elapsed + (durations[i] * (beat - from)) / (end - from)
    elapsed += durations[i]
  }
  return elapsed
}
export function newTimeline(onUpdate: () => void, onComplete: () => void) {
  const timeline = gsap.timeline({ paused: true, onUpdate, onComplete, defaults: { ease: 'none' } })
  durations.forEach((duration, i) => timeline.to(clock, { t: ends[i], duration }))
  return timeline
}
export function caption(t: number): [string, number] {
  if (t < 17) {
    const i = t < 7 ? 0 : 1
    return [
      config.captions[i],
      i ? smooth(7, 8, t) * (1 - smooth(12, 13, t)) : smooth(1, 2, t) * (1 - smooth(6, 7, t)),
    ]
  }
  const m = ((t - 17) / 12) * count,
    k = Math.floor(m)
  return [
    k < count
      ? config.memories[k === count - 1 ? config.memories.length - 1 : k % (config.memories.length - 1)]
      : '',
    smooth(0, 0.22, m - k) * (1 - smooth(0.8, 1, m - k)),
  ]
}
