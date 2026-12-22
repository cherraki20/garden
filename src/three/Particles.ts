import * as T from 'three'
import { config } from '../config/experience'
import { paper } from '../systems/assets'
import { level, random } from '../systems/director'
import { attr, layer, output, shader } from './common'
import type { Plant } from './Botany'

function stars() {
  const ctx = paper(1450, 600)
  ctx.fillStyle = 'white'
  ctx.font = '390px Great'
  ctx.textAlign = 'center'
  ctx.fillText(config.name, 617, 417, 1050)
  const pix = ctx.getImageData(0, 0, 1450, 600).data
  const positions: number[][] = []
  const step = [5, 4, 3][level] / Math.sqrt(config.particles)
  for (let y = 0; y < 600; y += step)
    for (let x = 0; x < 1450; x += step) {
      if (pix[(Math.floor(y) * 1450 + Math.floor(x)) * 4 + 3] > 90)
        positions.push([(x - 650) / 1200, (300 - y) / 1200, 0])
    }
  for (const [x, y, size] of [
    [0.436, 0.005, 0.059],
    [-0.47, 0.115, 0.032],
    [0.49, 0.118, 0.019],
  ]) {
    for (let i = 0; i < 360; i++) {
      const a = (i * Math.PI) / 180
      positions.push([
        x + size * Math.sin(a) ** 3,
        y +
          (size * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) /
            16,
        1,
      ])
    }
  }
  return positions
}
const fragment = `
varying vec4 tint;
void main(){
 float d=length(gl_PointCoord-.5)*2.;
 float glow=exp(-d*d*5.);
 gl_FragColor=vec4(tint.rgb*(1.+.32*glow),tint.a*(.88*exp(-28.*d*d)+.34*glow));
 ${output}
}`
function points(
  data: number[],
  params: number[],
  body: string,
  uniforms: Record<string, T.IUniform> = {},
) {
  const geo = new T.BufferGeometry()
  attr(geo, 'position', data, 3)
  attr(geo, 'params', params, 3)
  const mat = shader(
    `
  attribute vec3 params;
  varying vec4 tint;
  const vec3 gold=vec3(1.,.81,.49),blush=vec3(1.,.38,.65);
  void main(){
   float r=params.x,a=params.y,b=params.z;
   float shimmer=.82+.18*sin(wind*2.+a*70.);
   ${body}
   gl_PointSize*=resolution;
  }`,
    fragment,
    uniforms,
  )
  mat.blending = T.AdditiveBlending
  return layer(new T.Points(geo, mat), 10)
}
export function particles(plants: Plant[]) {
  const r = random(987)
  const letters = stars(),
    starts: number[] = [],
    seeds: number[] = [],
    trails: number[] = [],
    flies: number[] = [],
    params: number[] = []
  for (let i = 0; i < letters.length; i++) {
    const p = plants[Math.floor(r() * plants.length)]
    starts.push(r(), p.x, p.z)
  }
  const name = points(
    letters.flat(),
    starts,
    `
  float st=51.1+r*1.86+position.x*.84+position.z*.72;
  float f=smoothstep(st,st+2.79,t);
  vec4 proj=projectionMatrix*viewMatrix*vec4(a,.86+r*.43,b,1.);
  vec2 src=clamp(proj.xy/proj.w,vec2(-1.2,-1.),vec2(1.2,-.26));
  vec2 goal=position.xy*min(1.69,1.76*ratio)/vec2(ratio,1.)+vec2(0.,.329);
  vec2 pos=mix(src,goal,f)+sin(f*3.14159)*vec2(sin(r*112.+f*4.)*.24,.22+r*.27)*(1.-still);
  pos.y+=sin(f*9.)*.06*(1.-f);
  gl_Position=vec4(pos,0.,1.);
  gl_PointSize=(4.5+2.*r)*min(1.35,.84+ratio*.32);
  tint=vec4(mix(vec3(1.,.9,.73),blush,position.z),smoothstep(.0,.23,f)*(1.-smoothstep(58.8,60.1,t))*(.9+.1*sin(wind*3.+r*432.)));
 `,
  )
  for (let i = 0; i < 470 * config.particles; i++) {
    const a = r(),
      b = r(),
      id = r()
    for (let j = 0; j < 6; j++) {
      seeds.push(i === 0 ? 0 : id, j * 0.018, i === 0 ? 1 : 0)
      trails.push(id, a, b)
    }
  }
  const rain = points(
    seeds,
    trails,
    `
  float dt=t-28.45-position.y;
  float f=clamp((dt-position.x*3.15)/(3.55-.7*position.x),0.,1.);
  vec2 start=vec2(sign(a-.5)*.413/ratio,.16+(b-.5)*1.38);
  vec4 hit=projectionMatrix*viewMatrix*vec4(mix((a-.5)*5.,-.58,position.z),.013,mix(-b,0.,position.z),1.);
  vec2 end=hit.xy/hit.w;
  vec2 p=mix(start,end,f*f);
  p.x+=sin(3.14159*f)*(.16*sin(f*7.+r*275.)+.08)/ratio;
  p.y+=.16*sin(f*3.14159);
  gl_Position=vec4(p,0.,1.);
  gl_PointSize=(9.+10.*b+16.*position.z)*(1.-position.y*6.);
  tint=vec4(mix(blush,gold,a),smoothstep(.0,.18,f)*(1.-step(1.,f))*shimmer*(1.-position.y*9.));
 `,
  )
  for (let i = 0; i < [900, 1700, 2900][level] * config.particles; i++) {
    flies.push((r() - 0.5) * 24, r() * 3.6, -r() * 17 + 2)
    params.push(r(), r(), r())
  }
  const fire = points(
    flies,
    params,
    `
  vec3 p=position+vec3(.34*sin(wind*.67+r*48.),.39*cos(wind*.82+a*33.),.24*sin(wind+r*9.));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_PointSize=clamp((42.+r*45.)/gl_Position.w,2.,22.);
  tint=vec4(mix(gold,blush,step(.86,b)),(.54+.46*sin(wind*1.75+142.*b))*(.17+.83*night)*smoothstep(36.,40.,t)*(1.-.85*smoothstep(59.,61.,t)*(1.-step(64.1,t))));
 `,
  )
  const impact = new T.Vector3(),
    sparks = points(
      flies.slice(0, 390),
      params.slice(0, 390),
      `
  float f=clamp((now-impact.z)/1.4,0.,1.);
  vec2 p=impact.xy+vec2(cos(a*65.)/ratio,sin(a*65.))*(1.-pow(1.-f,3.))*.43*r;
  p.y+=f*.16-f*f*.17;
  gl_Position=vec4(p,0.,1.);
  gl_PointSize=9.+13.*b;
  tint=vec4(mix(gold,blush,a),1.-f);
 `,
      { impact: { value: impact } },
    )
  sparks.material.vertexShader = 'uniform vec3 impact;\n' + sparks.material.vertexShader
  const group = new T.Group()
  group.add(fire, rain, name, sparks)
  const v = new T.Vector3()
  function nearFly(x: number, y: number, camera: T.Camera, wind: number) {
    for (let i = 0; i < flies.length; i += 3) {
      v.set(
        flies[i] + 0.34 * Math.sin(wind * 0.67 + params[i] * 48),
        flies[i + 1] + 0.39 * Math.cos(wind * 0.82 + params[i + 1] * 33),
        flies[i + 2] + 0.24 * Math.sin(wind + params[i] * 9),
      ).project(camera)
      if (v.z < 1 && Math.hypot((v.x - x) * innerWidth, (v.y - y) * innerHeight) < 30) return true
    }
    return false
  }
  return {
    group,
    nearFly,
    impact,
    update(t: number, now: number) {
      fire.visible = t >= 36
      rain.visible = t > 28 && t < 35
      name.visible = t > 51 && t < 60.2
      sparks.visible = now > impact.z && now < impact.z + 1.4 && impact.z > 0
    },
  }
}
