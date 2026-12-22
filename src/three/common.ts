import * as T from 'three'
export const globals = {
  t: { value: 0 },
  wind: { value: 0 },
  ratio: { value: 1 },
  night: { value: 0 },
  still: { value: 0 },
  resolution: { value: 1 },
  now: { value: 0 },
}
export const header = `
uniform float t,wind,ratio,night,still,resolution,now;
float hash(float n){return fract(sin(n)*43758.5453);}
float hash2(vec2 n){return hash(dot(n,vec2(12.9898,78.233)));}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(hash2(a),hash2(a+vec2(1,0)),b.x),mix(hash2(a+vec2(0,1)),hash2(a+1.),b.x),b.y);
}
`
export const output = `
gl_FragColor.rgb=pow(max(vec3(0.),gl_FragColor.rgb),vec3(2.2));
#include <colorspace_fragment>
`
export const quad = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
export function shader(
  vertex: string,
  fragment: string,
  uniforms: Record<string, T.IUniform> = {},
  opaque = false,
) {
  return new T.ShaderMaterial({
    uniforms: { ...globals, ...uniforms },
    vertexShader: header + vertex,
    fragmentShader: header + fragment,
    transparent: !opaque,
    depthTest: opaque,
    depthWrite: opaque,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
}
export function attr(
  g: T.BufferGeometry,
  key: string,
  values: number[],
  size: number,
  instanced = false,
) {
  const A = instanced ? T.InstancedBufferAttribute : T.BufferAttribute
  g.setAttribute(key, new A(new Float32Array(values), size))
}
export function layer<G extends T.Object3D>(obj: G, order: number) {
  obj.frustumCulled = false
  obj.renderOrder = order
  return obj
}
export function texture(canvas: HTMLCanvasElement) {
  const tx = new T.CanvasTexture(canvas)
  tx.minFilter = T.LinearFilter
  tx.generateMipmaps = false
  return tx
}
