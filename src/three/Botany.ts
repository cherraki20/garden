import * as T from 'three'
import { config } from '../config/experience'
import { level, random } from '../systems/director'
import { attr, layer, output, shader } from './common'

export interface Plant {
  x: number
  z: number
  h: number
  size: number
  species: number
  seed: number
  born: number
  flash: number
}
type Tier = 'hero' | 'field' | 'far' | 'grass'
// Every patch is a grid in local blade coordinates (width, length).
// The third component selects its parametric surface. layer counts from outside in.
function patches(tier: Tier) {
  const coords: number[] = [],
    parts: number[] = [],
    indices: number[] = []
  const high = tier === 'hero',
    far = tier === 'far',
    r = random(222)
  function patch(kind: number, angle: number, ring: number, m: number, n: number) {
    const start = coords.length / 3,
      variation = r()
    for (let y = 0; y <= n; y++)
      for (let x = 0; x <= m; x++) {
        coords.push((x / m) * 2 - 1, y / n, kind)
        parts.push(angle, ring, variation)
        const i = start + y * (m + 1) + x
        if (x < m && y < n) indices.push(i, i + 1, i + m + 1, i + 1, i + m + 2, i + m + 1)
      }
  }
  if (tier === 'grass') patch(5, 0, 0, 1, 2)
  else {
    patch(0, 0, 0, high ? 8 : far ? 2 : 4, high ? 20 : far ? 1 : 6)
    for (let i = 0; i < (high ? 8 : far ? 1 : 4); i++)
      patch(1, i * 2.4, 0.12 + i * (high ? 0.092 : 0.17), high ? 6 : 2, high ? 10 : 3)
    if (high) for (let i = 0; i < 6; i++) patch(2, i * 1.047, 0, 3, 5)
    const rings = high ? [8, 7, 6, 5, 4, 3] : far ? [5] : [7, 5, 4]
    rings.forEach((n, j) => {
      for (let k = 0; k < n; k++)
        patch(
          3,
          (k * 6.283) / n + j * 2.4,
          j / Math.max(1, rings.length - 1),
          high ? 6 + level * 3 : far ? 2 : 4,
          high ? 7 + level * 3 : far ? 2 : 5,
        )
    })
    patch(4, 0, 0, high ? 16 : 6, high ? 8 : 2)
    if (high) for (let i = 0; i < 24; i++) patch(6, i * 2.4, r(), 3, 4)
  }
  const g = new T.InstancedBufferGeometry()
  attr(g, 'position', coords, 3)
  attr(g, 'part', parts, 3)
  g.setIndex(indices)
  return g
}
const vertex = `
attribute vec3 part;
attribute vec4 root,info;
varying vec3 P,C;
varying vec4 uvKind;
varying float shine;
const float PI=3.141593;
vec3 stem(float s,float id){
 // Cubic Bezier offset, with its lower tangent almost vertical.
 float b=s*s*(3.-2.*s);
 float w=sin(wind*1.14+root.x*1.5+root.y*.65)+.3*sin(wind*2.3+id*8.);
 return vec3((sin(id*45.)*.105*b+.08*s*(1.-s)*sin(6.*s+id*9.)+.031*w*s*s)*root.z,s*root.z,.065*sin(id*54.)*b*root.z);
}
void main(){
 float u=position.x,v=position.y,k=position.z;
 float id=info.y,kind=info.x,birth=info.z;
 float age=birth<0.?now+birth:t-birth;
 float speed=1.+step(37.,birth)*.7;
 age*=speed;
 if(age<=0.||root.z<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float grown=smoothstep(0.,1.48,age);
 float size=root.w,theta=part.x+id*25.,ring=part.y,r=part.z;
 vec3 outDir=vec3(cos(theta),0.,sin(theta)),across=vec3(-outDir.z,0.,outDir.x);
 vec3 up=vec3(0.,1.,0.);
 vec3 p=stem(grown,id);
 C=vec3(.114,.31,.21);
 shine=0.;
 if(k<.5){
  p=stem(v*grown,id)+vec3(cos(u*PI),0.,sin(u*PI))*(.012+.021*size)*(1.-.46*v);
 }else if(k==1.||k==5.){
  bool grass=k==5.;
  float f=grass?grown:smoothstep(ring,ring+.18,grown+.1*step(.999,grown));
  float len=grass?root.z:(.23+.22*r)*root.z;
  float width=grass?.019:len*.195;
  float side=u*width*pow(max(.0,sin(PI*pow(v,.86))),.72)*(1.+.052*cos(v*90.));
  if(grass)side=width*u*(1.-v*v);
  vec3 dir=outDir*(.12+f*(grass?.4:.78))*v+up*v*(1.1-.7*v*f+(grass?.38:0.));
  p=grass?vec3(0.):stem(min(grown,ring),id);
  p+=f*(dir*len+across*side+up*abs(side)*.32);
  p.x+=f*v*v*(grass?.14:.04)*sin(wind*1.3+root.x*2.+root.y)*len;
  C=mix(vec3(.04,.13,.12),vec3(.25,.49,.29),v*(.58+id*.5));
 }else{
  float bud=smoothstep(1.17,2.05,age);
  float start=2.02+.9*ring+r*.22;
  float open=smoothstep(start,start+1.,age);
  float lily=step(1.9,kind)*(1.-step(2.1,kind));
  float peony=step(.9,kind)*(1.-step(1.1,kind));
  float broad=step(3.9,kind);
  vec3 a=vec3(0.);
  if(k==2.){
   float f=smoothstep(1.75,2.54,age);
   a=outDir*(.09+.5*v)+up*v*(.74-1.08*f)+across*u*.155*sin(v*PI);
  }else if(k==3.){
   // Cup the petal across its width, then rotate the centreline out of the bud.
   float relax=.047*sin(4.*age+theta)*exp(-max(0.,age-start-1.)*2.);
   float tilt=.08+open*(1.36-1.2*ring+.12*r+.17*peony+.39*lily+.25*broad+relax);
   float len=(1.-.46*ring)*(.94+.14*r);
   float w=pow(max(0.,sin(PI*pow(v,1.46))),.42);
   if(lily>.5)w=sin(v*PI);
   float flare=u*w*(.58-.25*lily-.09*ring)*(.78+.22*open);
   float curl=.31*sin(v*PI)-.155*u*u*w+(.055+.06*peony)*sin(9.*u+theta)*v*v;
   float edge=(.036+.06*peony)*sin(u*13.+theta)*v*v*v;
   float radial=.075*(1.-ring)+v*sin(tilt)+curl*cos(tilt);
   float y=v*cos(tilt)-curl*sin(tilt)+.28*sin(v*PI*.74)*open+.1*ring+edge;
   a=(outDir*radial+up*y+across*flare)*len;
   if((lily+broad)>.5&&ring>.15)a*=.0;
   C=vec3(COLOR);
   float grad=.18+.82*pow(v,1.24);
   C=mix(C*vec3(.61,.25,.38),C,grad);
   C=mix(C,vec3(1.,.94,.89),(.06+.25*v*v*v)*(.78+r*.45));
   C*=.96+.07*r;
   shine=.36+.56*v+.08*ring;
  }else{
   float f=smoothstep(2.45,3.58,age);
   if(k==4.)a=vec3(.175*cos(PI*u)*sin(PI*v),.2-.17*cos(PI*v),.175*sin(PI*u)*sin(PI*v));
   else a=outDir*(.07+.19*ring*v)+up*(.16+(.27+.17*r)*v)+across*u*(.009+.018*step(.74,v));
   a*=f;
   C=vec3(1.,.69+.21*v,.24);shine=1.2;
  }
  float tilt=(.29+.95*id+.052*sin(wind+id*64.))*mix(.27,1.,smoothstep(1.85,3.5,age));
  a.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*a.yz;
  float twist=.92*sin(id*254.)*smoothstep(1.7,3.,age);
  a.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*a.xy;
  p+=a*size*bud;
 }
 float lit=smoothstep(.28,.78,night+.15-.018*length(root.xy)-.2*v);
 if(kind==5.)shine*=1.46;
 shine*=lit+1.4*max(0.,1.-abs(now-info.w-.32)*.68);
 P=vec3(root.x,0.,root.y)+p;
 uvKind=vec4(u,v,k,ring);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`.replace(
  'vec3(COLOR)',
  config.colors
    .map((c, i) => {
      const col = new T.Color(c).convertLinearToSRGB()
      return (
        (i === config.colors.length - 1 ? '' : 'kind<' + (i + 0.5) + '?') +
        'vec3(' +
        col.toArray().map((v) => v.toFixed(4)) +
        ')'
      )
    })
    .join(':'),
)
const fragment = `
varying vec3 P,C;
varying vec4 uvKind;
varying float shine;
void main(){
 float u=uvKind.x,v=uvKind.y,k=uvKind.z;
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 vec3 L=normalize(vec3(-.7,.48,-.6));
 float rim=pow(1.-abs(dot(N,normalize(cameraPosition-P))),3.);
 float sun=abs(dot(N,L));
 vec3 base=C*(.51+sun*.46+rim*.17);
 if(k==3.){
  float vein=sin(u*54.+sin(v*8.+u*4.)*.8);
  base+=C*(.022*vein+.12*pow(v,6.)+.08*(1.-uvKind.w));
  base*=.69+.31*smoothstep(0.,.66,v);
 }else if(k==1.)base+=.048*(1.-smoothstep(0.,.04,abs(u)));
 vec3 rgb=base*mix(vec3(1.15,.94,.78),vec3(.37,.4,.64),night);
 rgb+=shine*(C*.54+vec3(.22,.105,.11)*(rim+pow(v,5.)));
 rgb+=.07*shine*rim;
 rgb=1.-pow(max(vec3(.0),1.-rgb*.71),vec3(1.65));
 if(k==3.){
  float petalRim=pow(v,11.)+.45*pow(abs(u),8.);
  rgb+=vec3(.3,.19,.16)*petalRim*(.3+shine);
 }
 float dist=distance(P,cameraPosition);
 vec3 fog=mix(vec3(.97,.55,.52),vec3(.17,.12,.32),night);
 rgb=mix(rgb,fog,smoothstep(5.,32.,dist)*.94);
 gl_FragColor=vec4(rgb,smoothstep(.42,.88,dist));
 ${output}
}`
function batch(plants: Plant[], tier: Tier) {
  const geometry = patches(tier),
    material = shader(vertex, fragment)
  material.depthTest = true
  material.depthWrite = true
  const mesh = layer(new T.Mesh(geometry, material), tier === 'grass' ? -30 : -28)
  const root = new T.InstancedBufferAttribute(new Float32Array(plants.length * 4), 4)
  const info = new T.InstancedBufferAttribute(new Float32Array(plants.length * 4), 4)
  geometry.setAttribute('root', root)
  geometry.setAttribute('info', info)
  geometry.instanceCount = plants.length
  function sync() {
    // The planting pool is a packed prefix until full. Skip all unused slots on the GPU.
    geometry.instanceCount = plants.length
    while (geometry.instanceCount && !plants[geometry.instanceCount - 1].h) geometry.instanceCount--
    plants.forEach((p, i) => {
      root.setXYZW(i, p.x, p.z, p.h, p.size)
      info.setXYZW(i, p.species, p.seed, p.born, p.flash)
    })
    root.needsUpdate = info.needsUpdate = true
  }
  sync()
  return { mesh, sync }
}
export function garden() {
  const group = new T.Group(),
    r = random(1234)
  const plant = (
    x: number,
    z: number,
    h: number,
    size: number,
    species: number,
    born: number,
  ): Plant => ({ x, z, h, size, species, seed: r(), born, flash: -100 })
  const heroes = [
    plant(-0.58, 0, 1.15, 0.39, 0, 32),
    plant(0.59, -0.01, 1.24, 0.33, 1, 35.6),
    plant(0.13, 0.32, 0.67, 0.22, 5, 36.6),
  ]
  for (let i = 0; i < 13; i++) {
    const x = (i % 2 ? 1 : -1) * (0.85 + 0.175 * Math.floor(i / 2))
    heroes.push(
      plant(
        x,
        r() * 1.32 - 0.84,
        0.68 + r() * 0.89,
        0.19 + r() * 0.23,
        [1, 2, 0, 3, 6][i % 5],
        35.6 + r() * 2.1,
      ),
    )
  }
  const pool = Array.from({ length: 18 }, () => plant(0, 0, 0, 0, 0, 0))
  const field: Plant[] = [],
    far: Plant[] = [],
    grass: Plant[] = []
  const density = config.flowers * [0.48, 0.75, 1][level]
  for (let i = 0; i < 330 * density; i++) {
    const x = (r() - 0.5) * 13,
      z = 1.4 - r() * 10
    if (z > -0.8 && Math.abs(x) < 1.6) continue
    const h = 0.42 + r() * 0.74
    field.push(
      plant(
        x,
        z,
        h,
        0.06 + r() * 0.18,
        [0, 1, 2, 4, 6, 1, 3][Math.floor(r() * 7)],
        37.3 + Math.hypot(x, z) * 0.24 + r(),
      ),
    )
  }
  for (let i = 0; i < 3200 * density; i++) {
    const z = -3 - r() * 25,
      x = (r() - 0.5) * (13 - z * 1.55)
    far.push(
      plant(
        x,
        z,
        0.38 + r() * 0.84,
        0.06 + r() * 0.14,
        [1, 6, 0, 4, 2, 1, 3][Math.floor(3.49 + 2 * Math.sin(x * 0.8) + Math.cos(z) + r() * 0.5)],
        37.3 + Math.hypot(x, z) * 0.15 + r(),
      ),
    )
  }
  for (let i = 0; i < 10000 * density; i++) {
    const z = 2 - r() * 19,
      x = (r() - 0.5) * (14 - z)
    grass.push(plant(x, z, 0.12 + r() * 0.48, 0, 0, 31.8 + Math.hypot(x, z) * 0.18 + r()))
  }
  const detail = batch([...heroes, ...pool], 'hero'),
    medium = batch(field, 'field')
  const distant = batch(far, 'far').mesh
  group.add(detail.mesh, medium.mesh, distant, batch(grass, 'grass').mesh)
  let next = 0
  return {
    group,
    heroes,
    all: [...heroes, ...pool, ...field],
    update(t: number) {
      group.visible = t > 31.95
      medium.mesh.visible = distant.visible = t > 37.3
    },
    sync() {
      detail.sync()
      medium.sync()
    },
    grow(x: number, z: number, time: number) {
      Object.assign(
        pool[next++ % pool.length],
        plant(x, z, 0.53 + r() * 0.41, 0.18 + r() * 0.1, [0, 1, 2, 6][next % 4], -time),
      )
      detail.sync()
    },
    reset() {
      next = 0
      pool.forEach((p) => (p.h = 0))
      this.all.forEach((p) => (p.flash = -100))
      this.sync()
    },
  }
}
