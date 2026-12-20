import {T,V,tau,pi,cos,sin,abs,clamp,randFactory,rgb,lerp,smooth} from './math.js'
import {Batch,K} from './geo.js'
import common from './common.glsl'
import vertex from './surface.vert.glsl'
import koi from './koi.glsl'

export {cranes} from './cranes.js'
const white=rgb(0xf8f8f1),ink=rgb(0x201f23)
function fishShape(){
  const g=new Batch(K.koi),fin=rgb(0xfbdcb7)
  const profile=(t)=>Math.sqrt(Math.max(0,1-(t*2-1)**2))*(1.14-.57*t-.132*t*t)
  g.patch(26,20,(u,v)=>{
    let r=profile(u)
    return V(.465-u*.756,.093*r*cos(v*tau)-.018*u,.102*r*sin(v*tau))
  },white,K.koi,false,(n,p,u,v)=>V(.32*(.5-u),cos(v*tau)*1.03,sin(v*tau)).normalize())
  // Forked tail and flexible dorsal fin.
  for(let s of [-1,1]){
    g.patch(5,7,(u,t)=>V(-.241-.242*t+.049*t*u,(-.014+s*(.019+.098*t)*u),.004*sin(u*9.3)),fin,K.koi)
    g.patch(7,4,(u,t)=>V(.216-.131*u-.07*t,-.024+.012*t*sin(pi*u),s*(.063+.11*t*sin(pi*u)**.57)),fin,K.koi)
    g.patch(6,4,(u,t)=>V(-.034-.095*u-.095*t,-.046,s*(.037+.079*t*(Math.max(0,sin(pi*u))**.47))),fin,K.koi)
    g.ell(V(.369,.022,.064*s),.011,ink,K.koi,6,4)
    g.ell(V(.371,.026,.071*s),.0034,white,K.koi,5,3)
  }
  g.patch(10,4,(u,t)=>V(.204-.34*u-.06*t,.049*(1-u)+.031+.054*t*sin(pi*u),0),fin,K.koi)
  return g
}
// Steering is integrated in the same 60 Hz steps for playback and live input.
// No click, rest period or change of orbit ever writes a fish's position.
export function fishSchool(lake){
 const swimmers=lake.swimmers=[],rand=randFactory(5133),bank=lake.world.frost
 // Keep the koi out of the enclosed stilt foundations under the tea house.
 const waterRoom=(x,z)=>Math.min(bank.shore(x,z),Math.hypot(x-9.53,z+.83)-2.17)
 const crumbs=lake.crumbs=[]
 const geo=fishShape().mesh(null,'锦鲤').geometry
 for(let i=0;i<10;i++){
   const phase=rand(0,tau),color=i===2||i===5||i===7?1:0
   const uniforms={...lake.u,swimPhase:{value:phase},finBeat:{value:phase},thrust:{value:1},gold:{value:color},depthTone:{value:1}}
   const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:common+vertex,fragmentShader:common+koi})
   const fish=new T.Mesh(geo,mat)
   fish.name='锦鲤'
   fish.scale.setScalar([.736,.946,.991,.829,1.031,.793,.821,.908,.719,.967][i])
   lake.submerged.add(fish)
   const start=[2.494,2.224,.838,.486,3.661,3.971,4.426,5.161,5.494,3.785][i]
   const speed=[-.091,-.127,.105,.129,-.113,-.099,.135,-.121,-.094,-.146][i]
   const width=[8.23,7.81,7.888,8.16,7.05,7.623,7.13,7.7,7.3,8.36][i]
   const depth=[7.127,6.382,6.256,8.397,5.699,5.851,5.51,6.202,6.373,5.894][i]
   const s={fish,phase,start,speed,width,depth,index:i,pos:V(),size:fish.scale.x}
   fish.userData.swimmer=s
   swimmers.push(s)
 }
 let sequence=0
 lake.clearFeed=()=>{
   crumbs.length=0
   for(let s of swimmers)s.lure=null
 }
 lake.resetFish=()=>{
   lake.clearFeed()
   sequence=0
   for(let s of swimmers){
     const {start,speed,width,depth}=s
     s.pos.set(cos(start)*width,-.156,sin(start)*depth)
     s.heading=Math.atan2(cos(start)*depth*speed,-sin(start)*width*speed)
     s.pace=.72;s.turn=0;s.flee=-10;s.beat=s.phase;s.bite=-10;s.splash=-10;s.fear=null
     s.fish.position.copy(s.pos)
     s.fish.rotation.y=-s.heading
   }
 }
 lake.resetFish()
 lake.startleFish=(x,z,t,distance=1.45,selected=null)=>{
    for(let s of swimmers){
       const d=Math.hypot(x-s.pos.x,z-s.pos.z)
       if(s!==selected&&d>=distance)continue
       s.lure=null
       s.flee=t+(s===selected?1.38:.65+.68*(1-d/distance))
       s.fear={x,z,turn:s.index%2?1:-1}
    }
 }
 lake.feed=(x,z,t)=>{
   if(lake.world.iceAt(x,z))return 0
   let near=swimmers.map(s=>({s,d:Math.hypot(s.pos.x-x,s.pos.z-z)})).sort((a,b)=>a.d-b.d)
   const seed=sequence++*2.4
   // Distinct bites distributed around the touch. Existing swimmers turn from
   // their live heading. Distant fish stay in their part of the lake.
   const group=near.filter(({d,s})=>d<Math.max(6.7,near[0].d+1.14)&&s.flee<t).slice(0,3)
   const id=sequence
   for(let [i,{s,d}] of group.entries()){
     const a=seed+i*2.094,r=i===0?.115:.48
     let qx=x+cos(a)*r,qz=z+sin(a)*r
     if(waterRoom(qx,qz)<.245){qx=x;qz=z}
     const q={x:qx,z:qz,t,until:t+clamp(d/1.16+4.5,5.56,13),id,i,eaten:0}
     crumbs.push(q)
     s.lure={q,at:t+.16*i}
   }
   if(crumbs.length>18)crumbs.splice(0,crumbs.length-18)
   return group.length
 }
 const goAround=(x,z,dx,dz)=>{
    // Turn before the nose crosses a bank. A few samples along a ray make
    // shallow coves navigable without steering towards the opposite bank.
    for(let k=.31;k<1.17;k+=.245)if(waterRoom(x+k*dx,z+k*dz)<.325)return k
    return 1.29
 }
 function steer(s,t,dt){
   const p=s.pos,x=p.x,z=p.z,side=Math.sign(s.speed),heading=s.heading
   const hx=cos(heading),hz=sin(heading)
   // A few residents cruise the foreground. The others take a longer route
   // around both outer islands. Feed and splash events interrupt either route.
   const resident=s.index<3
   const centre=resident?6.04+.234*cos(.374*t+s.phase):0
   const lane=resident?1.26+.166*sin(.594*t+s.phase):s.depth+.281*sin(.91*t+s.phase)+.286
   const wide=resident?5.47+.718*sin(.263*t+s.phase):13.27+.53*sin(.679*t+s.phase)
   const a=Math.atan2((z-centre)/lane,x/wide)
   const future=a+side*(resident?.509:.262)
   let dx=wide*cos(future)-x,dz=centre+lane*sin(future)-z
   let desired=.45+3.35*abs(s.speed)+.114*sin(t*1.64+s.phase),turnRate=1.64
   let feeding=false,scared=t<s.flee
   if(s.lure&&(t>s.lure.q.until||s.lure.q.eaten||!crumbs.includes(s.lure.q)))s.lure=null
   if(s.lure&&t>=s.lure.at&&!scared){
      const q=s.lure.q
      dx=q.x-x;dz=q.z-z
      let dist=Math.hypot(dx,dz)
      let nose=Math.hypot(dx-hx*.396*s.size,dz-hz*.396*s.size)
      feeding=true
      turnRate=2.81
      desired=clamp(.245+(dist-.471)*.982,.27,1.61+.13*sin(s.phase))
      if(nose<.208||dist<.219){
        q.eaten=t;s.bite=t;s.lure=null
        lake.ring(q.x,q.z,t,.49)
        if(t-s.splash>.73){lake.actions.fx.burst(t,V(q.x,.007,q.z),'nibble',.66);s.splash=t}
      }
   }else if(scared){
      dx=x-s.fear.x-hz*.44*s.fear.turn;dz=z-s.fear.z+hx*.44*s.fear.turn
      desired=1.94;turnRate=3.62
   }
   let length=Math.max(.01,Math.hypot(dx,dz))
   dx/=length;dz/=length
   // Short-range separation with more room for two fish swimming head-on.
   for(let other of swimmers){
      if(s===other)continue
      const ax=x-other.pos.x,az=z-other.pos.z,d2=ax*ax+az*az
      if(d2>1.27)continue
      const d=Math.max(.035,Math.sqrt(d2))
      const push=smooth(feeding?.763:1.121,.227,d)*1.716/d
      dx+=ax*push;dz+=az*push
      if(ax*hx+az*hz<0)desired*=.52+.48*smooth(.266,.71,d)
   }
   const boat=lake.world.hull.position,bx=x-boat.x,bz=z-boat.z
   const wake=smooth(1.81,.53,Math.hypot(bx,bz))
   dx+=wake*bx*2.55;dz+=wake*bz*2.55
   if(waterRoom(x,z)<1.72){
      const clearance=goAround(x,z,hx,hz)
      if(clearance<1.29||goAround(x,z,dx,dz)<.94){
         let best=-1e5,choice=heading
         for(let j=-5;j<=5;j++){
            const direction=heading+j*.47,c=cos(direction),sn=sin(direction)
            const free=goAround(x,z,c,sn)
            const score=free*2.34+c*dx+sn*dz-.104*abs(j)+.414*waterRoom(x+c*.669,z+sn*.669)
            if(score>best){best=score;choice=direction}
         }
         dx=cos(choice);dz=sin(choice)
         desired=Math.min(desired,.166+clearance*.964)
         turnRate=3.18
      }
   }
   const angle=Math.atan2(dz,dx)-heading
   let error=Math.atan2(sin(angle),cos(angle))
   desired*=1-.639*smooth(.47,2.41,abs(error))
   s.turn=lerp(s.turn,clamp(4.71*error,-turnRate,turnRate),1-Math.exp(-dt*8.2))
   s.heading+=s.turn*dt
   s.pace+=clamp(desired-s.pace,-2.35*dt,(scared?4.1:1.64)*dt)
   const speed=s.pace*smooth(.092,.39,waterRoom(x+hx*.16,z+hz*.16))
   p.x+=cos(s.heading)*speed*dt;p.z+=sin(s.heading)*speed*dt
   const surfacing=smooth(1,.068,t-s.bite)
   const depth=-.152-.036*sin(1.29*t+s.phase)+(feeding?.036:0)+.109*surfacing-.137*smooth(.016,.63,s.flee-t)
   p.y=lerp(p.y,depth,1-Math.exp(-dt*5.93))
   s.beat+=dt*(3.08+4.21*speed+1.84*abs(s.turn))
 }
 lake.swimStep=(t,dt,w)=>{
   if(w[3]>.894){if(crumbs.length)lake.clearFeed();return}
   for(let j=crumbs.length-1;j>=0;j--){
     let q=crumbs[j]
     if(t>q.until||(q.eaten&&t>q.eaten+.25)||lake.world.iceAt(q.x,q.z))crumbs.splice(j,1)
   }
   for(let s of swimmers)steer(s,t,dt)
 }
 lake.dynamic.push(time=>{
   for(let s of swimmers){
     const fish=s.fish
     fish.visible=lake.u.winter.value<.881
     if(!fish.visible)continue
     fish.position.copy(s.pos)
     fish.rotation.set(.054*s.turn,-s.heading,.156*smooth(.793,.0,time-s.bite)-.113*smooth(.341,1.01,s.flee-time),'YZX')
     const u=fish.material.uniforms
     u.depthTone.value=clamp(1.02+1.63*s.pos.y+.061*sin(time*.917+s.phase),.31,.951)
     u.finBeat.value=s.beat
     u.thrust.value=.48+.41*s.pace+.129*abs(s.turn)
   }
 })
}
