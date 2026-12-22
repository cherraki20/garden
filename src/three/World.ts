import * as T from 'three'
import { clock, level, smooth } from '../systems/director'
import { layer, output, quad, shader } from './common'

export function sky() {
  const mat = shader(
    quad,
    `
 varying vec2 v;
 uniform mat4 rays;
 float clouds(vec2 p){
  float amount=.0,amp=.53;
  for(int i=0;i<${level === 0 ? 3 : 5};i++){
   amount+=amp*noise(p);p=mat2(1.8,1.1,-1.1,1.8)*p;amp*=.5;
  }
  return amount;
 }
 void main(){
  vec2 p=v-.5;
  p.x*=ratio;
  vec3 intro=vec3(.011,.009,.027)+vec3(.18,.042,.105)*exp(-length(p)*3.)*smoothstep(11.,16.,t);
  if(t<=31.65){
   gl_FragColor=vec4(intro,1.);
   ${output}
   return;
  }
  vec3 dir=normalize((rays*vec4(v*2.-1.,1.,1.)).xyz);
  float y=dir.y,x=atan(dir.x,-dir.z);
  float dusk=smoothstep(41.,47.,t);
  float haze=clouds(vec2(x*2.+wind*.016,y*7.));
  vec3 horizon=mix(vec3(1.,.8,.59),vec3(1.,.42,.47),dusk);
  vec3 top=mix(vec3(.38,.39,.69),vec3(.29,.1,.43),dusk);
  vec3 color=mix(horizon,top,smoothstep(-.05,.57,y+.16*haze));
  color+=smoothstep(.48,.81,haze)*vec3(.27,.17,.11);
  vec3 midnight=mix(vec3(.35,.16,.42),vec3(.018,.026,.107),smoothstep(-.05,.34,y));
  float dust=exp(-abs(y-.27-.25*x)*7.);
  midnight+=vec3(.23,.12,.32)*dust*haze;
  for(int i=0;i<2;i++){
   float scale=i==0?62.:128.;
   vec2 s=vec2(x,y)*scale;
   float h=hash2(floor(s));
   vec2 offset=fract(s)-.2-.6*vec2(hash(h),hash(h+.27));
   midnight+=smoothstep(.76,1.,h)*(.62+.29*sin(wind*.95+435.*h))*exp(-length(offset)*11.);
  }
  color=mix(color,midnight,night);
  float d=length(vec2(x+.24*min(ratio,1.),y-.21+.26*dusk));
  color+=(vec3(1.,.58,.28)*exp(-d*7.)+.76*(1.-smoothstep(.045,.048,d)))*(1.-night);
  vec2 moonUV=p-vec2((t>59.?mix(.29,-.38,smoothstep(59.,61.,t)*step(1.03,ratio)):.29)*ratio,.289);
  float m=length(moonUV);
  float rad=min(.05,.083*ratio);
  color+=night*vec3(.94,.82,.68)*(.38*exp(-m*13.)+(1.-smoothstep(rad-.001,rad+.001,m))*(.64-.24*noise(moonUV*87.)));
  for(int i=0;i<3;i++){
   float fi=float(i);
   float ridge=(noise(vec2(x*6.,fi))*.06+noise(vec2(x*23.,fi))*.017)-fi*.021;
   vec3 hills=mix(vec3(.48,.25,.38),vec3(.055,.045,.155),night);
   color=mix(color,mix(hills,horizon,(1.-night)*(.48-.15*fi)),1.-smoothstep(ridge-.008,ridge,y));
  }
  if(y<0.){
   vec2 ground=cameraPosition.xz-dir.xz*cameraPosition.y/y;
   vec3 soil=mix(vec3(.14,.19,.114),vec3(.025,.033,.087),night);
   color=mix(color,soil*(.64+.48*noise(ground*3.)),1.-smoothstep(10.,30.,length(ground)));
   float range=length(ground-vec2(-.58,0.));
   float ripple=exp(-abs(range-(t-32.)*1.5)*17.);
   color+=(ripple+exp(-range*3.))*vec3(1.,.46,.22)*smoothstep(31.88,32.,t)*(1.-smoothstep(32.,33.9,t));
  }
  color=mix(intro,color,smoothstep(31.65,39.,t)*.99);
  gl_FragColor=vec4(color,1.);
  ${output}
 }`,
    { rays: { value: new T.Matrix4() } },
  )
  return layer(new T.Mesh(new T.PlaneGeometry(2, 2), mat), -100)
}

export const orbit = { yaw: 0, pitch: 0, x: 0, y: 0 }
const path = [
  // beat, camera xyz, point of interest xyz
  [0, 0, 1.65, 4.32, 0, 1.58, 0],
  [28, 0, 1.65, 4.16, 0, 1.58, 0],
  [32, -0.14, 1.59, 3.94, -0.12, 1.43, 0],
  [34, -0.73, 1.32, 1.94, -0.44, 1.28, 0],
  [36, -0.39, 1.54, 1.85, -0.43, 1.22, 0],
  [39, 0, 1.68, 4.26, 0, 1.5, 0],
  [43, 1.18, 4.25, 6.3, 0, 1.26, -3.4],
  [46, 1.6, 2.18, 4.65, 0.38, 1.54, -3.5],
  [49, 0.1, 1.27, 2.1, 0, 1.42, -3.2],
  [53, -0.3, 1.4, 3.18, 0, 2.56, -2],
  [58, 0, 1.46, 3.55, 0, 2.61, -2],
  [61, 0, 1.7, 4.33, 0, 1.63, 0],
  [64, 0, 1.7, 4.33, 0, 1.63, 0],
]
const curve = (i: number) =>
  new T.CatmullRomCurve3(
    path.map((p) => new T.Vector3(p[i], p[i + 1], p[i + 2])),
    false,
    'catmullrom',
    0.31,
  )
const travel = curve(1),
  look = curve(4),
  target = new T.Vector3()
export function direct(camera: T.PerspectiveCamera, t: number, ratio: number) {
  let n = 0
  while (n < path.length - 2 && path[n + 1][0] < t) n++
  const u = Math.min(1, Math.max(0, (t - path[n][0]) / (path[n + 1][0] - path[n][0])))
  const s = (n + 0.52 * u + 0.48 * smooth(0, 1, u)) / (path.length - 1)
  travel.getPoint(s, camera.position)
  look.getPoint(s, target)
  const narrow = Math.max(0, 1 - ratio)
  camera.position.z += narrow * (0.43 + 1.65 * smooth(32, 34, t) * (1 - smooth(36, 39, t)))
  target.x -= narrow * 0.22 * smooth(32, 34, t) * (1 - smooth(36, 39, t))
  target.y += narrow * 0.62 * smooth(32, 34, t) * (1 - smooth(36, 39, t))
  if (clock.reduced) {
    camera.position.set(0, 1.7, 4.4)
    target.set(0, 1.56 + smooth(51, 54, t) * (1 - smooth(58, 61, t)), 0)
  }
  if (ratio <= 1.03 && t <= 64) target.y -= 0.79 * smooth(59, 61, t)
  orbit.x += (orbit.yaw - orbit.x) * 0.12
  orbit.y += (orbit.pitch - orbit.y) * 0.12
  target.x += orbit.x
  target.y += orbit.y
  camera.lookAt(target)
  camera.updateMatrixWorld()
}
