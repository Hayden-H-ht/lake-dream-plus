import {T,V,clamp,lerp,smooth,fb,noise,sin,cos,randFactory} from './math.js'

// Red = time when this patch can carry weight. Green = distance from the
// nearest dry triangle. Use the same interpolated field for drawing and contact.
const res=16, rx=18*res, rz=15*res, W=rx*2+1, H=rz*2+1
export class FreezeField {
 constructor({field,w,d}){
   const dist=this.distance=new Float32Array(W*H).fill(1000)
   for(let j=0;j<=d*2;j++){
     for(let i=0;i<=w*2;i++){
       if(field[i][j]>-.072)dist[(rz-d+j)*W+i+rx-w]=0
     }
   }
   // Chamfer distance transform. Include smaller islands, not just the mainland.
   for(let step of [1,-1]){
     for(let y=step>0?1:H-2;y>0&&y<H-1;y+=step){
       for(let x=step>0?1:W-2;x>0&&x<W-1;x+=step){
         const k=y*W+x,m=k-W*step
         dist[k]=Math.min(dist[k],dist[k-step]+1,dist[m]+1,dist[m-1]+1.4142,dist[m+1]+1.4142)
       }
     }
   }
   const pixels=this.pixels=new Uint8Array(W*H*4)
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
     const k=j*W+i,x=(i-rx)/res,z=(rz-j)/res
     const d=dist[k]/res
     const wind=fb(x*.58+.27*z,z*.91)
     const finger=fb(x*2.3,z*2.6)+.29*noise(x*6,z*8)
     const front=.144+.627*(1-Math.exp(-d*.326))
     const arrival=front+(.065*wind+.029*finger)*smooth(0,.74,d)+.018*wind
     pixels[k*4]=Math.round(255*clamp(arrival,.105,.865))
     pixels[k*4+1]=Math.round(255*clamp(d/6))
     pixels[k*4+2]=Math.round(255*clamp(.5+.24*finger))
     pixels[k*4+3]=255
   }
   this.texture=new T.DataTexture(pixels,W,H,T.RGBAFormat)
   this.texture.minFilter=this.texture.magFilter=T.LinearFilter
   this.texture.needsUpdate=true
   this.bounds=new T.Vector2(res/W,-res/H)
   this.seeds=Array.from({length:6},()=>new T.Vector4())
   this.holes=Array.from({length:8},()=>new T.Vector4())
   this.holeHits=new Uint8Array(this.holes.length)
   this.reset()
 }
 reset(){
   this.winter=0;this.time=0;this.cursor=0
   this.seeds.forEach(s=>s.set(0,0,-100,0))
   this.holes.forEach(s=>s.set(0,0,-100,0))
   this.holeHits.fill(0)
 }
 sample(x,z,dist=false){
   const a=clamp(rx+x*res,0,W-1.00001),b=clamp(rz-z*res,0,H-1.00001)
   const i=a|0,j=b|0,h=a-i,g=b-j
   const f=dist?this.distance:this.pixels,n=dist?1:4,k=(i+j*W)*n,m=k+W*n
   return lerp(lerp(f[k],f[k+n],h),lerp(f[m],f[m+n],h),g)/(dist?res:255)
 }
 shore(x,z){return this.sample(x,z,true)}
 seed(x,z,t){
    this.seeds[this.cursor++%this.seeds.length].set(x,z,t,1)
 }
 update(w,t){
   this.winter=w;this.time=t
   if(w<.005||w>.998)for(let s of this.seeds)s.w=0
   // Impact holes are persistent while winter is fully frozen. Clear them
   // only after the thaw has returned the lake to open water.
   if(w<.005){
     for(let s of this.holes)s.w=0
     this.holeHits.fill(0)
   }
 }
 strength(x,z){
   const w=this.winter
   if(w<.008)return -1
   let phase=w>.98?1:w-this.sample(x,z)
   for(let h of this.seeds){
     if(!h.w)continue
     const r=Math.hypot(x-h.x,z-h.y),age=this.time-h.z
     phase=Math.max(phase,.177*smooth(0,.84,age)-.099*r-.038)
   }
   for(let h of this.holes){
     if(!h.w)continue
     const age=this.time-h.z
     if(age>20.)continue
     const radius=h.w*(.68+.32*smooth(0,.84,age))
     if(Math.hypot(x-h.x,z-h.y)<radius)return -1
   }
   return phase
 }
 solid(x,z){return this.strength(x,z)>=0}
 break(x,z,t,force=1){
   let index=this.holes.findIndex((h,i)=>this.holeHits[i]&&Math.hypot(h.x-x,h.y-z)<.62)
   if(index<0){
     index=this.holes.reduce((best,h,i)=>h.z<this.holes[best].z?i:best,0)
     this.holeHits[index]=0
   }
   const slot=this.holes[index]
   if(slot.z<=t-20)this.holeHits[index]=0
   const hits=Math.min(3,this.holeHits[index]+1)
   this.holeHits[index]=hits
   const radius=clamp(.24+force*.105+Math.max(0,hits-1)*.11,.28,.86)
   slot.set(x,z,t,hits>=3?radius:0)
   // The first two impacts only deepen the fracture field. The third impact
   // removes the ice collision and exposes the water below.
   return hits>=3?radius:0
 }
}

// Small sets of translucent ribbons sit on the actual ice, behind any objects
// on the surface. A stylus stroke grows tiny side crystals. A sliding ball
// leaves a muted, broader pair of runners. Both gradually frost over.
export function iceTraces(lake){
 const cap=3400, geometry=new T.BufferGeometry()
 const xyz=new Float32Array(cap*12),meta=new Float32Array(cap*12)
 const index=new Uint16Array(cap*6)
 for(let i=0;i<cap;i++){
    let k=i*4
    index.set([k,k+1,k+2,k+2,k+1,k+3],i*6)
 }
 geometry.setIndex(new T.BufferAttribute(index,1))
 geometry.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('stroke',new T.BufferAttribute(meta,3).setUsage(T.DynamicDrawUsage))
 const material=new T.ShaderMaterial({uniforms:lake.u,side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`
     attribute vec3 stroke;
     varying vec3 v;
     void main(){
       v=stroke;
       gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec3 v;
     uniform float dusk,time,winter;
     void main(){
       float a=time-v.x;
       if(a<0.)discard;
       float trail=step(v.y,0.);
       float d=abs(v.z);
       float fade=(1.-smoothstep(mix(16.,3.,trail),mix(25.,8.,trail),a))*smoothstep(.48,.84,winter);
       float ink=(1.-smoothstep(.12,1.,d))*abs(v.y);
       vec3 lit=mix(vec3(.86,.969,1.),vec3(.2,.415,.55),trail);
       lit=mix(lit,vec3(.96,.99,1.),.89*trail*smoothstep(.4,.78,d));
       lit*=mix(vec3(1.),vec3(.62,.79,1.),dusk);
       gl_FragColor=vec4(lit,ink*fade);
     }`})
 const mesh=new T.Mesh(geometry,material)
 mesh.name='霜笔与滑痕';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=-1
 lake.fx.add(mesh)
 const rand=randFactory(3379)
 let cursor=0,dirty=false,until=-100
 function line(x,z,u,v,w,t,alpha,end=w){
    let dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
    if(d<.001)return
    dx/=d;dz/=d
    const at=(cursor++%cap)*12
    xyz.set([x-w*dz,.006,z+w*dx,x+w*dz,.006,z-w*dx,u-end*dz,.006,v+end*dx,u+end*dz,.006,v-end*dx],at)
    meta.set([t,alpha,1,t,alpha,-1,t,alpha,1,t,alpha,-1],at)
    dirty=true;until=Math.max(until,t+(alpha<0?8:25))
 }
 function branch(x,z,a,len,width,t){
   const u=x+cos(a)*len,v=z+sin(a)*len
   line(x,z,u,v,width,t,.92,.003)
   for(let side of [-1,1])for(let j=1;j<=2;j++){
     let h=j*.316,b=a+side*1.03
     let sx=lerp(x,u,h),sz=lerp(z,v,h)
     line(sx,sz,sx+cos(b)*len*.278,sz+sin(b)*len*.278,width*.6,t+h*.144,.83,.002)
   }
 }
 function draw(a,b,t){
   const len=a.distanceTo(b),angle=Math.atan2(b.z-a.z,b.x-a.x)
   if(len<.002){
      const offset=rand(0,1.047)
      for(let i=0;i<6;i++)branch(b.x,b.z,i*1.0472+offset,.307,.026,t)
      return
   }
   line(a.x,a.z,b.x,b.z,.032,t,.966)
   let n=Math.ceil(len/.117)
   for(let i=0;i<n;i++){
     let f=(i+.5)/n
     for(let s of [1,-1]){
       const x=lerp(a.x,b.x,f),z=lerp(a.z,b.z,f),r=rand(.044,.174)
       let q=angle+s*rand(.636,1.14)
       line(x,z,x+cos(q)*r,z+sin(q)*r,.013,t+rand(.011,.063),.747,.001)
     }
   }
 }
 function slide(a,b,t,r){
   line(a.x,a.z,b.x,b.z,r*.526,t,-.48)
 }
 function clear(){
   cursor=0;until=-100;mesh.visible=false;geometry.setDrawRange(0,0)
 }
 function sync(t){
   mesh.visible=t<until&&lake.u.winter.value>.48
   if(!dirty)return
   dirty=false
   geometry.setDrawRange(0,Math.min(cursor,cap)*6)
   for(let a of Object.values(geometry.attributes))a.needsUpdate=true
 }
 return {draw,slide,clear,sync,mesh}
}
