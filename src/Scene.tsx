import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Preload } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as T from 'three'
import { clock, level, smooth } from './systems/director'
import { globals } from './three/common'
import { portrait } from './three/Portrait'
import { garden } from './three/Botany'
import { particles } from './three/Particles'
import { direct, sky, orbit } from './three/World'
import { photos } from './config/experience'

type Interaction = { discover: (id: number) => void }
const maxDpr = Math.min(devicePixelRatio, [1, 1.5, 1.75][level])
function Stage({ discover }: Interaction) {
  const { camera, gl, setDpr } = useThree()
  const { film, field, dust, background } = useMemo(() => {
    const field = garden()
    return { film: portrait(), field, dust: particles(field.heroes), background: sky() }
  }, [])
  const run = useRef(-1),
    slow = useRef(0)
  const bloom = useRef<import('postprocessing').BloomEffect>(null)
  const hit = useRef(new T.Vector3())
  useFrame(({ size }, dt) => {
    if (clock.hidden) return
    const t = clock.t,
      ratio = size.width / size.height
    if (run.current !== clock.run) {
      run.current = clock.run
      field.reset()
      dust.impact.z = 0
      orbit.x = orbit.y = orbit.yaw = orbit.pitch = 0
    }
    if (!clock.paused) clock.wind += Math.min(dt, 0.07)
    if (!clock.explore) {
      orbit.yaw = 0
      orbit.pitch = 0
    }
    if (!clock.paused && t > 1 && dt > 0.042) slow.current++
    else slow.current = Math.max(0, slow.current - 1)
    if (slow.current > 26 && gl.getPixelRatio() > 0.79) {
      slow.current = 0
      setDpr(Math.max(0.78, gl.getPixelRatio() * 0.82))
    }
    globals.t.value = t
    globals.wind.value = clock.wind * (clock.reduced ? 0.05 : 1)
    globals.now.value = clock.wind
    globals.night.value = smooth(45.7, 51.4, t)
    globals.ratio.value = ratio
    globals.still.value = +clock.reduced
    globals.resolution.value = gl.getPixelRatio()
    if (bloom.current) bloom.current.intensity = 0.24 + globals.night.value * 0.37
    direct(camera as T.PerspectiveCamera, t, ratio)
    background.material.uniforms.rays.value.multiplyMatrices(
      camera.matrixWorld,
      camera.projectionMatrixInverse,
    )
    film.update(t)
    field.update(t)
    dust.update(t, clock.wind)
    if (clock.t >= 32 && clock.t < 32.4 && dust.impact.z === 0) {
      hit.current.set(-0.58, 0, 0).project(camera)
      dust.impact.set(hit.current.x, hit.current.y, clock.wind)
    }
  })
  useEffect(() => {
    const el = gl.domElement
    let pressed = false,
      dragged = false,
      x = 0,
      y = 0
    function down(e: PointerEvent) {
      if (!clock.explore) return
      pressed = true
      dragged = false
      x = e.clientX
      y = e.clientY
      el.setPointerCapture(e.pointerId)
    }
    function move(e: PointerEvent) {
      if (!pressed) return
      const dx = e.clientX - x,
        dy = e.clientY - y
      if (!dragged && Math.hypot(dx, dy) < 7) return
      dragged = true
      orbit.yaw = T.MathUtils.clamp(orbit.yaw - (dx / innerWidth) * 5, -3.6, 3.6)
      orbit.pitch = T.MathUtils.clamp(orbit.pitch + (dy / innerHeight) * 3, -1.4, 0.95)
      x = e.clientX
      y = e.clientY
    }
    function up(e: PointerEvent) {
      if (!pressed) return
      pressed = false
      if (dragged || !clock.explore) return
      const px = (e.clientX / innerWidth) * 2 - 1,
        py = 1 - (e.clientY / innerHeight) * 2
      dust.impact.set(px, py, clock.wind)
      let best = -1,
        nearest = 1
      // Use expanded projected bloom radii so a fingertip can also select narrow petals.
      field.all.forEach((p, i) => {
        if (!p.h) return
        const id = p.seed,
          wx =
            p.x +
            p.h *
              (Math.sin(id * 45) * 0.105 +
                0.031 * Math.sin(globals.wind.value * 1.14 + p.x * 1.5 + p.z * 0.65))
        const pos = new T.Vector3(wx, p.h + p.size * 0.18, p.z + p.size * 0.17)
        const radius = Math.max(24, (innerHeight * 1.21 * p.size) / camera.position.distanceTo(pos))
        pos.project(camera)
        const d = Math.hypot((px - pos.x) * innerWidth, (py - pos.y) * innerHeight) / 2 / radius
        if (pos.z < 1 && d < nearest) {
          nearest = d
          best = i
        }
      })
      if (best >= 0) {
        field.all[best].flash = clock.wind
        field.sync()
        if (best < field.heroes.length)
          discover(best === 2 ? -1 : best === 7 ? -2 : best === 8 ? -3 : best % photos.length)
        return
      }
      if (dust.nearFly(px, py, camera, globals.wind.value)) return
      const ray = new T.Raycaster()
      ray.setFromCamera(new T.Vector2(px, py), camera)
      const point = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3())
      if (point && point.z > -18 && point.z < 3.45) field.grow(point.x, point.z, clock.wind)
    }
    const cancel = () => {
      pressed = false
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
    }
  }, [camera, gl, discover, field, dust])
  return (
    <>
      <primitive object={background} />
      <primitive object={film.group} />
      <primitive object={field.group} />
      <primitive object={dust.group} />
      <Preload all />
      {level > 0 && (
        <EffectComposer multisampling={0}>
          <Bloom
            ref={bloom}
            luminanceThreshold={0.72}
            luminanceSmoothing={0.19}
            mipmapBlur
            levels={level === 2 ? 5 : 3}
            intensity={0.44}
          />
        </EffectComposer>
      )}
    </>
  )
}
export default function Scene({ discover, freeze }: { freeze: boolean } & Interaction) {
  return (
    <Canvas
      frameloop={freeze ? 'demand' : 'always'}
      dpr={maxDpr}
      camera={{ fov: 46, near: 0.07, far: 75 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      flat
    >
      <Stage discover={discover} />
    </Canvas>
  )
}
