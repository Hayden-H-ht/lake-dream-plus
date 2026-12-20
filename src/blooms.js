import {T,V,pi,tau,cos,sin,clamp,smooth,lerp,mul,mix,rgb,rng,randFactory,polar} from './math.js'
import {Batch,K} from './geo.js'

// All flowers share a mesh. The petal hinges and the little bowl at their
// base belong to individual flowers, so tapping one never snaps another shut.
export function buildLotus(g,p,size,key,pink){
 const petals=[],first=g.n,random=randFactory(1+Math.round(key*163253))
 const rose=rgb(pink?0xe14a81:0xc97a9b),cream=rgb(pink?0xffe9de:0xfff7e8)
 const lip=rgb(pink?0xfb7eab:0xf1bdd1)
 const S=size*1.13
 for(let ring=0;ring<3;ring++){
   const count=8-ring,angle=ring*1.42+rng(0,.48)
   for(let i=0;i<count;i++){
     const value=rng(.921,1.127),az=i*tau/count+angle
     const curl=rng(.85,1.16),len=S*[1.68,1.474,1.183][ring]*rng(.925,1.133)
     const x=cos(az),z=sin(az),width=S*[.49,.425,.324][ring]
     const radius=S*(.224-.021*ring),base=p.y+S*(.043+ring*.083)
     const origin=V(p.x+x*radius,base,p.z+z*radius)
     const start=g.n
     // Open geometry. Rims turn up, the midrib is lower, tips curl outward.
     g.patch(6,9,(u,t)=>{
        const side=u*2-1,belly=Math.sin(pi*t)**.708
        const radial=len*t+.041*S*belly
        const transverse=side*width*(.118*(1-t)+belly*(.836+.29*t))
        const h=S*((.049+.131*ring)*t+(.337+.041*ring)*t*t*curl+
          (.156*side*side-.072)*belly+.082*t**6+.029*Math.sin(3*az)*belly*side)
        return V(origin.x+x*radial-z*transverse,base+h,origin.z+z*radial+x*transverse)
     },(u,t)=>{
        const body=mix(rose,cream,smooth(.04,.712,t))
        const edge=smooth(.7,1,t)*.91+Math.abs(u-.5)**2*.576
        const vein=.033*cos(u*6*pi)+.071*(u===.5?1:0)
        return mul(mix(body,lip,clamp(edge)),(.907+vein+.055*t)*(.58+.42*value))
     },K.lotus,false,n=>n.y<0?n.negate():n,(u,t)=>[key,t])
     petals.push({start,end:g.n,x,z,origin,ring,delay:random(0,.147)+.349*ring,tilt:[.741,.967,1.022][ring]*curl})
   }
 }
 const center=g.n,seed=rgb(0xe99029),pollen=rgb(0xffce47)
 g.ell(p.clone().add(V(0,.305*S,0)),V(.384*S,.224*S,.384*S),seed,K.lotus,17,8)
 g.ell(p.clone().add(V(0,.48*S,0)),V(.238*S,.097*S,.238*S),rgb(0xe9bd41),K.lotus,14,6)
 for(let i=0;i<9;i++){
   g.ell(p.clone().add(polar(i*2.4,S*(i===0?0:.145),S*.568)),S*.027,rgb(0xa07523),K.lotus,5,3)
 }
 for(let i=0;i<29;i++){
   const a=i*2.4,pt=p.clone().add(polar(a,S*.222,S*.274))
   const top=p.clone().add(polar(a,S*random(.328,.432),S*random(.455,.671)))
   g.line(pt,top,S*.014,pollen,K.lotus,4,S*.009)
   g.ell(top,V(.041*S,.065*S,.041*S),i%3?pollen:seed,K.lotus,6,4)
 }
 for(let i=center;i<g.n;i++){
   g.data[i*12+10]=key
   g.data[i*12+11]=.54
 }
 return {p,size,key,pink,first,end:g.n,petals,center,openness:0,anim:null,levels:[0,0,0]}
}

function lifecycle(petal,f,t){
 const a=f.anim
 if(!a)return 0
 const elapsed=t-a.start
 const delay=a.open?petal.delay:.898-petal.delay
 const k=smooth(delay,delay+(a.open?1.245:1.04),elapsed)
 const q=lerp(petal.from,a.open?1:0,k)
 if(!a.open)return q
 // Relax from a brief, mild overshoot. The flowers hold open before closing.
 return (q+.046*Math.sin(k*pi)*k)*smooth(11.63-petal.delay,8.941-petal.delay,elapsed)
}
function pose(f,t,attr){
 const d=attr.array,rest=f.original
 let sum=0
 for(const petal of f.petals){
    const {start,end,origin,x,z,ring,tilt}=petal
    const fraction=lifecycle(petal,f,t)
    f.levels[ring]+=fraction/(8-ring)
    sum+=fraction
    const a=tilt*(1-fraction)
    const c=cos(a),s=sin(a)
    for(let k=start*12;k<end*12;k+=12){
       const j=k-f.first*12
       // Rotate around the local tangent, including normals. Petal lengths
       // remain constant through the entire unfolding and closing cycle.
       const radial=x*(rest[j]-origin.x)+z*(rest[j+2]-origin.z)
       const h=rest[j+1]-origin.y
       const dr=(c-1)*radial-s*h
       d[k]=rest[j]+x*dr;d[k+2]=rest[j+2]+z*dr
       d[k+1]=origin.y+s*radial+c*h
       const n=x*rest[j+3]+z*rest[j+5],ny=rest[j+4]
       const dn=(c-1)*n-s*ny
       d[k+3]=rest[j+3]+x*dn;d[k+4]=s*n+c*ny;d[k+5]=rest[j+5]+z*dn
    }
 }
 f.openness=sum/f.petals.length
 for(let k=f.center*12;k<f.end*12;k+=12){
    const j=k-f.first*12
    const spread=.742+.258*f.openness
    d[k]=f.p.x+(rest[j]-f.p.x)*spread
    d[k+1]=rest[j+1]+f.size*.077*f.openness
    d[k+2]=f.p.z+(rest[j+2]-f.p.z)*spread
 }
 attr.addUpdateRange(f.first*12,(f.end-f.first)*12)
}
export function bindLotus(mesh,flowers){
 const data=mesh.geometry.attributes.position.data
 data.setUsage(T.DynamicDrawUsage)
 for(const f of flowers){
   f.original=data.array.slice(f.first*12,f.end*12)
   pose(f,0,data)
 }
 mesh.geometry.boundingSphere.radius+=.28
 mesh.userData.blooms=flowers
 return flowers
}

// Per-plant attributes keep stems anchored and move the pollen disks and petals
// together. They are read by the same vertex shader for colour, mirror and shadow.
export function bindStems(mesh,flowers){
 const data=new Float32Array(mesh.geometry.attributes.position.count*4)
 for(const f of flowers){
    const {root,tip,first,end}=f
    for(let i=first;i<end;i++){
       const k=4*i
       data[k]=root.x;data[k+1]=root.y;data[k+2]=root.z;data[k+3]=tip.y-root.y
    }
 }
 mesh.geometry.setAttribute('plant',new T.BufferAttribute(data,4))
 mesh.userData.stems=flowers
 mesh.geometry.boundingSphere.radius+=.34
}

const pulses=()=>Array.from({length:4},()=>new T.Vector4(0,0,-100,0))
export function flowerMotion(lake,add){
 const pond=pulses(),field=pulses()
 const u=lake.u
 u.pondWave={value:pond};u.meadowWave={value:field}
 const lotus=lake.main.getObjectByName('睡莲').geometry.attributes.position.data
 const airborne=driftingPetals(add)
 let pi0=0,fi=0
 function reset(){
   for(const q of [...pond,...field])q.z=-100
   pi0=fi=0
   for(const f of lake.blooms){
      f.anim=null;f.levels.fill(0)
      pose(f,0,lotus)
   }
   lotus.needsUpdate=true
   airborne.reset()
 }
 function bloom(f,t){
   if(!f||lake.world.iceAt(f.p.x,f.p.z))return false
   const open=!f.anim||!f.anim.open||t-f.anim.start>8.9
   for(const petal of f.petals)petal.from=lifecycle(petal,f,t)
   f.anim={start:t,open}
   pond[pi0++%pond.length].set(f.p.x,f.p.z,t,open?1:.66)
   lake.ring(f.p.x,f.p.z,t,.603)
   lake.ring(f.p.x,f.p.z,t+.488,.327)
   lake.actions.fx.burst(t,f.p,'dew',open?1.31:.71)
   if(open)lake.actions.fx.burst(t+.79,f.p,'gold',1.)
   lake.lastShadow=-100
   return open
 }
 function brush(p,t,petals=true){
   const slot=field[fi++%field.length]
   slot.set(p.x,p.z,t,petals?1:.751)
   if(petals){
      airborne.release(p,t)
      lake.actions.fx.burst(t+.048,p,'gold',1.36)
   }
   lake.lastShadow=-100
 }
 function sync(t,w){
   if(!lake.renderer)lotus.clearUpdateRanges()
   let dirty=false
   for(const f of lake.blooms){
     if(!f.anim)continue
     const elapsed=t-f.anim.start
     if(f.key<w[3]*1.69||elapsed>(f.anim.open?11.67:2.04))f.anim=null
     f.levels.fill(0)
     pose(f,t,lotus)
     dirty=true
   }
   if(dirty)lotus.needsUpdate=true
   airborne.draw(t,w[3])
 }
 return {reset,bloom,brush,sync,pond,field}
}

// A small pool of curved petals tumbles on the gust. Footprints are local
// to each tap, independent of the large tree's falling blossom effect.
function driftingPetals(add){
 const g=new Batch(K.petal),petals=[],r=randFactory(93241)
 for(let i=0;i<42;i++){
    const first=g.n
    const c=rgb([0xffc8d1,0xfff4de,0xf992b5,0xffe6ef,0xf5a99d][i%5])
    g.patch(4,5,(u,t)=>V((2*u-1)*.36*sin(pi*t)**.62,.118*sin(pi*t)+.128*(2*u-1)**2,t-.51),
         (u,t)=>mul(c,.732+.273*t),K.freePetal,false,null,()=>[.98,0])
    petals.push({first,end:g.n,t:-100})
 }
 const mesh=add(g,'花雨')
 mesh.userData.noPick=true;mesh.frustumCulled=false;mesh.visible=false
 const attr=mesh.geometry.attributes.position.data,original=attr.array.slice()
 attr.setUsage(T.DynamicDrawUsage)
 let cursor=0
 function release(p,t){
    for(let j=0;j<13;j++){
       const a=2.39996*j+t*.366
       const h=r(.026,.289)
       const f=petals[cursor++%petals.length]
       Object.assign(f,{x:p.x+cos(a)*h,y:p.y+r(-.073,.067),z:p.z+sin(a)*h,t:t+r(.012,.23)+h*.412,
         a,s:r(.056,.095),vx:r(.351,1.08),rise:r(.205,.524),life:r(1.47,2.176),spin:r(2.61,6.242)})
    }
 }
 function draw(t,cold){
    let active=false
    const d=attr.array
    for(let f of petals){
       const age=t-f.t
       if(age<0||age>f.life||cold>.582){
          for(let k=f.first*12;k<f.end*12;k+=12)d[k+1]=-1
          continue
       }
       active=true
       const spin=f.a+age*f.spin,bend=1.21*sin(spin*.809)+.29
       const q=sin(spin),c=cos(spin),a=sin(bend),b=cos(bend)
       const progress=1-Math.exp(-age*2.4),radius=progress*f.vx*.79
       const x=f.x+cos(f.a)*radius+.233*age+.057*sin(spin)*progress
       const y=f.y+f.rise*progress+.042*sin(2.17*spin)*progress-.299*age**1.84
       const z=f.z+sin(f.a)*radius+.047*cos(spin)*progress
       const s=f.s*smooth(0,.153,age)*smooth(f.life,f.life*.652,age)
       for(let k=f.first*12;k<f.end*12;k+=12){
          for(let n=0;n<=3;n+=3){
            const r=original[k+n],v=original[k+n+1],h=original[k+n+2]
            const l=v*b-h*a,m=v*a+h*b
            const scale=n?1:s
            d[k+n]=(n?0:x)+(r*c+m*q)*scale
            d[k+n+1]=(n?0:y)+l*scale
            d[k+n+2]=(n?0:z)+(-r*q+m*c)*scale
          }
       }
    }
    mesh.visible=active
    if(active)attr.needsUpdate=true
 }
 return {draw,release,reset(){for(let p of petals)p.t=-100;mesh.visible=false;cursor=0}}
}
