// World units are metres. Y points up. X and Z span the lake.
import * as T from 'three'
export {T}
export const pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos, abs=Math.abs, sqrt=Math.sqrt
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const up=V(0,1,0), right=V(1,0,0), forward=V(0,0,1)
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
export const lerp=(a,b,f)=>a+(b-a)*f
export function smooth(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function randFactory(seed) {
  return (a=0,b=1)=>{
    seed=(seed+0x6D2B79F5)|0
    let t=Math.imul(seed^seed>>>15,1|seed)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return lerp(a,b,((t^t>>>14)>>>0)/4294967296)
  }
}
export const rng=randFactory(713518)
export const pick=a=>a[Math.floor(rng()*a.length)]
export const polar=(a,r=1,y=0)=>V(cos(a)*r,y,sin(a)*r)
export const unit=()=>{let y=rng(-1,1);return polar(rng(0,tau),sqrt(1-y*y),y)}
export const times=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
export const rgb=(hex,s=1)=>[(hex>>16)/255*s,((hex>>8)&255)/255*s,(hex&255)/255*s]
export const mul=(c,s)=>[c[0]*s,c[1]*s,c[2]*s]
export const mix=(a,b,s)=>[lerp(a[0],b[0],s),lerp(a[1],b[1],s),lerp(a[2],b[2],s)]
const table=Float32Array.from({length:65536},randFactory(17).bind(null,-1,1))
const sample=(i,j)=>table[(i&255)+((j&255)<<8)]
export function noise(x,y) {
  let i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j)
  return lerp(lerp(sample(i,j),sample(i+1,j),u),lerp(sample(i,j+1),sample(i+1,j+1),u),v)
}
export function fb(x,y){return noise(x,y)+.5*noise(x*2.38+2,y*2.38)+.225*noise(x*5.4,y*5.4)}
export function randomMap() {
  const n=512,r=randFactory(4872),buffer=Uint8Array.from({length:n*n*4},()=>r(0,256))
  const t=new T.DataTexture(buffer,n,n,T.RGBAFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
  return t
}
export const makeUniforms=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{value:v}]))
export function spline(data,t,idx=1) {
  if(t<=data[0][0])return data[0][idx]
  for(let i=1;i<data.length;i++){
    const a=data[i-1],b=data[i]
    if(t<=b[0])return lerp(a[idx],b[idx],smooth(a[0],b[0],t))
  }
  return data[data.length-1][idx]
}
