import {
  useState,
  useRef,
  useEffect,
  lazy,
  Suspense,
  useCallback,
  Component,
  type ReactNode,
} from 'react'
import { createRoot } from 'react-dom/client'
import { config as c } from './config/experience'
import { preloaded, images } from './systems/assets'
import { caption, chapters, clock, newTimeline, secondsFor, smooth } from './systems/director'
import { score } from './systems/audio'
import { Invitation } from './Invitation'
import { Dust } from './Dust'
import { Fallback } from './Fallback'
import './styles.css'

const Scene = lazy(() => import('./Scene'))
const webgl = !!document.createElement('canvas').getContext('webgl2')
const ui = c.ui
document.documentElement.lang = c.lang
document.documentElement.dir = c.dir
class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
function Memory({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (index < 0) return
    const el = ref.current!,
      image = images[index]
    el.width = image.width
    el.height = image.height
    el.getContext('2d')!.drawImage(image, 0, 0)
  }, [index])
  return index < 0 ? <p>{c.secrets[-index - 1]}</p> : <canvas ref={ref} aria-label={c.name} />
}
function App() {
  const [mode, setMode] = useState<'intro' | 'film' | 'letter' | 'garden'>('intro')
  const [ready, setReady] = useState(false),
    [paused, pause] = useState(false),
    [hidden, hide] = useState(document.hidden)
  const [muted, mute] = useState(false),
    [reduced, reduce] = useState(clock.reduced)
  const [memory, discover] = useState<number | null>(null)
  const title = useRef<HTMLParagraphElement>(null),
    quote = useRef<HTMLParagraphElement>(null),
    line = useRef<HTMLDivElement>(null)
  const tl = useRef<ReturnType<typeof newTimeline> | null>(null)
  const [inspector, inspect] = useState(import.meta.env.DEV && location.search.includes('inspect'))
  const reveal = useCallback((id: number) => {
    discover(id)
    clock.explore = false
  }, [])
  function update() {
    const t = clock.t,
      [text, alpha] = caption(t)
    if (title.current) {
      if (title.current.textContent !== text) title.current.textContent = text
      title.current.style.opacity = String(alpha)
    }
    if (quote.current)
      quote.current.style.opacity = String(smooth(54.9, 56, t) * (1 - smooth(58.9, 60, t)))
    if (line.current) line.current.style.transform = 'scaleX(' + t / 64 + ')'
  }
  function seek(at: number) {
    tl.current?.pause().seek(secondsFor(at), true)
    score.pause()
    pause(at !== 65)
    clock.t = at
    clock.wind = at
    clock.paused = true
    clock.explore = at === 65
    discover(null)
    setMode(at === 0 ? 'intro' : at === 65 ? 'garden' : at >= 60 ? 'letter' : 'film')
    if (at === 0) pause(false)
    requestAnimationFrame(update)
  }
  useEffect(() => {
    preloaded.then(() => setReady(true))
    tl.current = newTimeline(update, () => {
      clock.t = 65
      setMode('garden')
    })
    tl.current.call(() => setMode('letter'), [], secondsFor(60.45))
    function keys(e: KeyboardEvent) {
      if (import.meta.env.DEV && e.key === 'i') inspect((v) => !v)
      if (e.key === 'Escape') discover(null)
    }
    function visibility() {
      clock.hidden = document.hidden
      hide(document.hidden)
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('keydown', keys)
    return () => {
      tl.current?.kill()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('keydown', keys)
    }
  }, [])
  useEffect(() => {
    clock.explore = mode === 'garden' && memory === null
    clock.paused = paused || hidden || mode === 'intro'
    if (clock.paused) {
      tl.current?.pause()
      score.pause()
    } else {
      if (ready && (mode === 'film' || (mode === 'letter' && clock.t < 64))) tl.current?.play()
      if (score.ctx && score.ctx.state !== 'running') score.resume()
    }
  }, [hidden, paused, mode, memory, ready])
  function start() {
    clock.t = clock.wind = 0
    clock.run++
    clock.explore = false
    score.start()
    tl.current?.pause(0, true)
    pause(false)
    discover(null)
    setMode('film')
    if (ready) tl.current?.restart()
  }
  const intro = mode === 'intro',
    letter = mode === 'letter',
    garden = mode === 'garden'
  const fallback = <Fallback discover={reveal} />
  return (
    <main className={[mode, reduced ? 'reduced' : '', paused ? 'paused' : ''].join(' ')}>
      {ready &&
        (webgl && !(import.meta.env.DEV && location.search.includes('fallback')) ? (
          <Boundary fallback={fallback}>
            <Suspense fallback={null}>
              <Scene freeze={hidden || intro} discover={reveal} />
            </Suspense>
          </Boundary>
        ) : (
          fallback
        ))}
      <div className="art" aria-hidden="true" />
      <Dust />
      {intro ? (
        <Invitation start={start} />
      ) : (
        <>
          <div className="wave" key={clock.run} />
          <p className="caption" ref={title} />
          <p className="quote" ref={quote}>
            {c.quote[0]}
            <br />
            <em>{c.quote[1]}</em>
          </p>
          {mode === 'film' && <div className="progress" ref={line} />}
          {mode === 'film' && paused && (
            <nav>
              <button onClick={start}>↺ &nbsp;{ui.replay}</button>
            </nav>
          )}
        </>
      )}
      {letter && (
        <section className="letterPanel">
          <article tabIndex={0}>
            {c.letter.map((p, i) => (
              <p style={{ animationDelay: i * 0.28 + 's' }} key={p}>
                {p}
              </p>
            ))}
            <strong>{c.author}</strong>
            <button
              className="action"
              onClick={() => {
                clock.t = 65
                tl.current?.pause()
                pause(false)
                setMode('garden')
              }}
            >
              {ui.explore} <span>→</span>
            </button>
          </article>
        </section>
      )}
      {garden && (
        <>
          <p className="hint">{ui.hint}</p>
          <nav>
            <button
              onClick={() => {
                clock.t = 64
                setMode('letter')
              }}
            >
              {ui.letter}
            </button>
            <button onClick={start}>↺ &nbsp;{ui.replay}</button>
          </nav>
          {memory !== null && (
            <button
              className="memory"
              onPointerUp={() => discover(null)}
              onClick={(e) => {
                if (e.detail === 0) discover(null)
              }}
              aria-label={ui.close}
            >
              <Memory index={memory} />
              <span>×</span>
            </button>
          )}
        </>
      )}
      <div className="initials" aria-label={c.author + ' and ' + c.name}>
        {c.author[0]}
        <i>&amp;</i>
        {c.name[0]}
      </div>
      <aside>
        {!intro && (
          <button
            aria-label={ui.motion}
            title={ui.motion}
            aria-pressed={reduced}
            onClick={() => {
              clock.reduced = !reduced
              reduce(!reduced)
            }}
          >
            <svg viewBox="0 0 24 24">
              <path d="M2 8h12a3 3 0 1 0-3-3M3 12h16a2.5 2.5 0 1 0-2-4M5 16h8a3 3 0 1 1-3 3" />
              {reduced && <path d="M3 3l18 18" />}
            </svg>
          </button>
        )}
        {!intro && (
          <button
            aria-label={paused ? ui.play : ui.pause}
            onClick={() => {
              if (paused) score.resume()
              pause(!paused)
            }}
          >
            <svg viewBox="0 0 24 24">
              {paused ? <path d="M6 4l13 8-13 8Z" /> : <path strokeWidth="2.5" d="M9 5v14M15 5v14" />}
            </svg>
          </button>
        )}
        <button
          className="sound"
          aria-label={ui.music}
          aria-pressed={!muted}
          onClick={() => {
            score.muted = !muted
            mute(!muted)
            score.volume()
            if (muted && !intro && !paused) score.resume()
          }}
        >
          {[6, 13, 20, 10, 16, 7].map((v, i) => (
            <i key={v} style={{ height: muted ? 2 : v, animationDelay: -i * 0.34 + 's' }} />
          ))}
        </button>
      </aside>
      {import.meta.env.DEV && inspector && (
        <select aria-label="Scene" defaultValue="" onChange={(e) => seek(Number(e.target.value))}>
          <option disabled value="">
            Scene
          </option>
          {Object.entries(chapters).map(([k, t]) => (
            <option key={k} value={t}>
              {k}
            </option>
          ))}
        </select>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
