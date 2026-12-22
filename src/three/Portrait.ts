import * as T from 'three'
import { silhouette } from './Silhouette'
import { photos, count, traceFinal } from '../config/experience'
import { images, paper } from '../systems/assets'
import { level, random } from '../systems/director'
import { attr, layer, output, quad, shader, texture } from './common'

const fit = `
uniform float aspect,idx;
uniform vec2 focus;
uniform sampler2D photo,cutout;
uniform float isolate;
float sceneTime(){return idx==0.?t:(t-17.)*${count}.0/12.-idx+1.;}
vec4 frame(){
 float closeUp=idx==0.?smoothstep(9.,14.,t)*(1.-still):0.;
 float settle=smoothstep(28.,32.,t);
 float h=1.04+.27*closeUp+.035*clamp(sceneTime(),0.,1.)*(1.-still);
 if(aspect>1.)h=min(h,max(.72,1.15*ratio/aspect));
 if(idx==${count}.0)h=mix(h,.87,settle);
 vec2 dims=vec2(aspect/ratio,1.)*h;
 vec2 center=vec2(.5,.52)+vec2((.5-focus.x)*dims.x,(focus.y-.5)*(.22+closeUp*.38));
 center.x+=.012*sin(sceneTime()*2.)*(1.-still)*step(.5,idx);
 center.y+=.07*settle;
 float macro=smoothstep(32.,33.8,t)*(1.-smoothstep(36.5,38.5,t));
 if(ratio>.97)center.x+=.293*macro;
 else {
   center.y+=.054*macro;
   dims*=1.-.27*macro;
 }
 if(idx==${count}.0&&isolate>.5){
  float around=smoothstep(31.,33.6,t);
  dims*=mix(1.,1.2,around);
  center.y+=.044*around;
  if(ratio<=.97)center.y-=.033*around;
 }
 if(t>59.){
  bool wide=ratio>1.03;
  dims=vec2(aspect/ratio,1.)*(wide?1.03:.65);
  center=vec2(wide?.28:.5,wide?.557:.681);
 }
 return vec4(center-dims*.5,dims);
}
float feather(vec2 p){
 vec2 q=(p-.5)*2.;
 return (1.-smoothstep(.68,1.,abs(q.x)))*(1.-smoothstep(.7,1.,abs(q.y)))*(1.-smoothstep(.82,1.25,length(q)));
}
float reveal(vec2 p){
 float n=noise(p*6.)*.13+noise(p*60.)*.05;
 float d=idx==0.?1.-p.y:(mod(idx,2.)<.5?p.x:1.-p.x);
 float a=idx==0.?(t-13.)/2.35:sceneTime()/.23;
 return smoothstep(-.26,.12,a*1.55-d-n);
}`

const photoFragment =
  fit +
  `
varying vec2 v;
void main(){
 vec4 rect=frame();
 vec2 p=(v-rect.xy)/rect.zw;
 float fade=feather(p);
 if(idx==${count}.0&&isolate>.5){
   vec2 delta=vec2(.0032,.0019);
   float mask=texture2D(cutout,p).a*.4;
   for(int j=0;j<6;j++){
    float a=float(j)*1.047198;
    mask+=texture2D(cutout,p+delta*vec2(cos(a),sin(a))).a*.1;
   }
   mask*=1.-smoothstep(.52,.74,1.-p.y);
   fade=mix(fade,mask,smoothstep(30.,33.,t));
 }
 if(fade<.001)discard;
 float mask=reveal(p);
 float leave=idx==0.?smoothstep(17.,17.65,t):smoothstep(.98,1.21,sceneTime());
 if(idx==${count}.0)leave=smoothstep(38.7,40.8,t)*(1.-smoothstep(59.,61.,t));
 vec3 rgb=texture2D(photo,p).rgb;
 if(idx==1.&&aspect>1.)rgb=pow(rgb,vec3(.76));
 rgb+=vec3(1.,.68,.45)*mask*(1.-mask)*1.4;
 gl_FragColor=vec4(rgb,fade*mask*(1.-leave));
 ${output}
}`
const asciiVertex =
  fit +
  `
attribute vec4 sampleData;
uniform vec2 cells;
varying vec2 glyph;
varying vec4 ink;
void main(){
 vec2 p=sampleData.xy;
 float lum=sampleData.z,r=sampleData.w;
 float progress=smoothstep(1.35,3.55,t-(1.-p.y)*5.+.45*r+.42*noise(p*10.));
 float mixIn=reveal(p);
 vec4 rect=frame();
 vec2 target=p*rect.zw+rect.xy;
 float spin=wind*.24+r*42.;
 vec2 scatter=vec2(hash(r*11.),hash(r*73.))-.5;
 vec2 origin=.5+scatter*1.45+vec2(cos(spin),sin(spin))*.075;
 vec2 pos=mix(origin,target,progress);
 float drift=(1.-progress)*(1.-still);
 vec2 plane=position.xy;
 float a=drift*2.*sin(spin);
 plane=mat2(cos(a),sin(a),-sin(a),cos(a))*plane;
 vec2 size=rect.zw/cells*vec2(1.26,1.12);
 pos+=plane*size*(1.+drift*r*1.7);
 gl_Position=vec4(pos*2.-1.,0.,1.);
 float flicker=hash(floor(wind*3.+r)*.14+r);
 float letter=floor(mix(flicker*25.,clamp(lum*15.+.65*flicker,0.,15.),progress));
 glyph=vec2((letter+uv.x)/25.,uv.y);
 vec3 color=mix(vec3(1.,.97,.95),texture2D(photo,p).rgb*1.45,smoothstep(12.65,14.4,t));
 float value=mix(.09+.52*pow(r,4.),.15+lum*1.38,progress);
 ink=vec4(color*value,(1.-mixIn)*mix(.5,feather(p),progress)*smoothstep(.05,1.7,t));
}`
const asciiFrag = `uniform sampler2D atlas;varying vec2 glyph;varying vec4 ink;
void main(){
 gl_FragColor=vec4(ink.rgb,ink.a*texture2D(atlas,glyph).a);
 ${output}
}`
export function portrait() {
  const group = new T.Group()
  const cutout = silhouette()
  const frames = images.map((img, i) => {
    const uniforms = {
      cutout: { value: cutout },
      isolate: {
        value: +(traceFinal && photos[count].file === 'final.jpg' && images.indexOf(img) === count),
      },
      photo: { value: texture(img) },
      focus: { value: new T.Vector2(...(photos[i].focus ?? [0.5, 0.4])) },
      idx: { value: i },
      aspect: { value: img.width / img.height },
    }
    const mesh = layer(
      new T.Mesh(new T.PlaneGeometry(2, 2), shader(quad, photoFragment, uniforms)),
      -80 + i,
    )
    group.add(mesh)
    return mesh
  })
  const letters = ' .,:;-~=+*xX#%&@01HINDA79'
  const ctx = paper(25 * 32, 50)
  ctx.font = 'bold 43px Mono'
  ctx.textAlign = 'center'
  ctx.fillStyle = 'white'
  Array.from(letters).forEach((s, i) => ctx.fillText(s, 32 * i + 16, 40))
  const cols = [78, 125, 187][level],
    rows = Math.round(((cols * images[0].height) / images[0].width) * 0.62)
  const samples = paper(cols, rows)
  samples.drawImage(images[0], 0, 0, cols, rows)
  const pix = samples.getImageData(0, 0, cols, rows).data,
    r = random(89)
  const data: number[] = []
  for (let i = 0; i < cols * rows; i++) {
    const l = (pix[i * 4] * 0.299 + pix[i * 4 + 1] * 0.587 + pix[i * 4 + 2] * 0.114) / 255
    data.push(
      ((i % cols) + 0.5) / cols,
      1 - (Math.floor(i / cols) + 0.5) / rows,
      Math.min(1, Math.max(0.04, (l - 0.045) * 1.14)),
      r(),
    )
  }
  const g = new T.InstancedBufferGeometry()
  const base = new T.PlaneGeometry()
  g.index = base.index
  g.attributes = base.attributes
  attr(g, 'sampleData', data, 4, true)
  g.instanceCount = cols * rows
  // Reuse glyphs on the last photograph as they peel away into the seed trails.
  const atlas = texture(ctx.canvas)
  const edge = layer(
    new T.Mesh(
      g,
      shader(
        fit +
          `
  attribute vec4 sampleData;
  varying vec2 glyph;
  varying vec4 ink;
  void main(){
   float r=sampleData.w;
   vec2 p=sampleData.xy;
   float side=sign(p.x-.5);
   float dt=(t-27.7)-r*3.4;
   float release=smoothstep(.0,1.55,dt);
   vec4 rect=frame();
   vec2 pos=rect.xy+rect.zw*p;
   pos.x+=side*release*(.068+.046*sin(wind*2.+r*22.))/ratio;
   pos.y+=release*(.08-.33*release);
   float spin=release*side*1.4;
   pos+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy*vec2(.011/ratio,.017)*(1.-.6*release);
   gl_Position=vec4(pos*2.-1.,0.,1.);
   glyph=vec2((floor(r*21.)+3.+uv.x)/25.,uv.y);
   float show=smoothstep(.32,.435,abs(p.x-.5))*(1.-smoothstep(.46,.5,abs(p.x-.5)));
   ink=vec4(mix(vec3(1.,.54,.75),vec3(1.,.84,.5),r),show*smoothstep(-.4,.28,dt)*(1.-release));
  }`,
        asciiFrag,
        { ...frames[count].material.uniforms, atlas: { value: atlas } },
      ),
    ),
    -59,
  )
  group.add(edge)
  const ascii = layer(
    new T.Mesh(
      g,
      shader(asciiVertex, asciiFrag, {
        ...frames[0].material.uniforms,
        atlas: { value: atlas },
        cells: { value: new T.Vector2(cols, rows) },
      }),
    ),
    -60,
  )
  group.add(ascii)
  return {
    group,
    update(t: number) {
      edge.visible = t > 27.3 && t < 32.7
      ascii.visible = t < 16
      frames.forEach((m, i) => {
        const u = ((t - 17) * count) / 12 - i + 1
        m.visible =
          i === 0
            ? t > 12.8 && t < 18
            : u > -0.1 && (i === count ? t < 41 || (t >= 59 && t <= 64) : u < 1.24)
      })
    },
  }
}
