import { config, song } from '../config/experience'

// A soft felt-key arpeggio when no recording has been provided.
class Score {
  ctx?: AudioContext
  gain?: GainNode
  media?: HTMLAudioElement
  timer = 0
  step = 0
  muted = false
  running = false
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.gain = this.ctx.createGain()
      this.gain.gain.value = 0
      this.gain.connect(this.ctx.destination)
      if (song) {
        const a = (this.media = new Audio(song))
        a.loop = config.music.loop
        this.ctx.createMediaElementSource(a).connect(this.gain)
        a.onerror = () => {
          this.media = undefined
          this.compose()
        }
      }
    }
    this.step = 0
    if (this.media) this.media.currentTime = config.music.offset
    this.resume()
  }
  volume() {
    if (this.ctx)
      this.gain?.gain.setTargetAtTime(this.muted ? 0 : config.music.volume, this.ctx.currentTime, 0.35)
  }
  resume() {
    this.running = true
    void this.ctx?.resume().catch(() => {})
    void this.media?.play().catch(() => {})
    this.volume()
    if (!this.media) this.compose()
  }
  pause() {
    this.running = false
    this.media?.pause()
    void this.ctx?.suspend()
    clearInterval(this.timer)
  }
  compose() {
    clearInterval(this.timer)
    const c = this.ctx,
      out = this.gain
    if (!c || !out || !this.running) return
    const play = () => {
      const i = this.step++,
        k = i % 8
      const chord = [
        [50, 57, 62, 66, 69, 66, 76, 69],
        [47, 54, 62, 66, 73, 69, 66, 62],
        [43, 50, 59, 62, 69, 66, 62, 59],
        [45, 52, 61, 64, 71, 69, 64, 61],
      ][Math.floor(i / 8) % 4]
      for (const harmonic of [1, 2, 3]) {
        const osc = c.createOscillator(),
          env = c.createGain(),
          t = c.currentTime
        osc.frequency.value = 440 * 2 ** ((chord[k] - 69) / 12) * harmonic
        osc.connect(env).connect(out)
        env.gain.setValueAtTime(0, t)
        env.gain.linearRampToValueAtTime((k === 0 ? 0.22 : 0.125) / harmonic ** 2, t + 0.035)
        env.gain.exponentialRampToValueAtTime(0.0001, t + 4.8 / harmonic)
        osc.start(t)
        osc.stop(t + 5)
      }
    }
    play()
    this.timer = window.setInterval(play, 620)
  }
}
export const score = new Score()
