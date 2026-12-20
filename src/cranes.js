import {T,V,tau,pi,sin,cos,lerp,smooth,clamp,rgb,mul,mix,polar} from './math.js'
import {Batch,K} from './geo.js'

const ivory=rgb(0xf3f3e9),pearl=rgb(0xd5dedc),ink=rgb(0x181b22),leg=rgb(0x3b3740)
const red=rgb(0xc72415),eye=rgb(0xf8c054),horn=rgb(0x917656)
const ease=(v,goal,rate,dt)=>lerp(v,goal,1-Math.exp(-dt*rate))
const vectorAngle=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
const batch=()=>new Batch(K.bird)
const axis=V(1,0,0),place=(obj,a,b)=>{
  const d=V().subVectors(b,a)
  obj.scale.x=d.length()
  obj.position.copy(a)
  obj.quaternion.setFromUnitVectors(axis,d.normalize())
}
function headShape(){
 const g=batch()
 g.ell(V(),V(.063,.041,.04),ink,K.bird,19,12)
 g.ell(V(-.011,.025,0),V(.048,.022,.038),ivory,K.bird,14,9)
 g.ell(V(.012,.037,0),V(.042,.013,.031),red,K.bird,16,9)
 g.line(V(.045,.001,0),V(.213,-.011,0),.016,horn,K.bird,9,.001,true)
 g.line(V(.052,-.012,0),V(.207,-.011,0),.009,rgb(0x51453d),K.bird,7,.001)
 for(let side of [-1,1]){
   g.ell(V(.028,.01,side*.036),V(.0075,.0074,.0038),eye)
   g.ell(V(.029,.01,side*.039),.0047,ink)
   g.ell(V(.031,.012,side*.042),.0017,ivory,K.bird,6,4)
 }
 return g
}
function torsoShape(){
 const g=batch()
 g.ell(V(),V(.216,.099,.094),ivory,K.bird,24,13)
 g.ell(V(.088,.014,0),V(.129,.098,.092),ivory,K.bird,17,11)
 g.ell(V(-.126,.029,0),V(.178,.071,.081),pearl,K.bird,15,9)
 for(let side of [-1,1]){
   g.ell(V(-.029,-.061,.043*side),V(.051,.063,.04),ivory)
   for(let i=0;i<6;i++){
     const z=side*(.015+.0092*i)
     g.curve([V(-.123,.041,z),V(-.24,.036,z),V(-.316+.013*i,-.029+.013*i,z+.004*side)],
       [.027,.022,.002],i>2?pearl:ink,K.bird,6,5)
   }
 }
 return g
}

// Each wing has a leading edge, overlapping coverts and individually curved
// primaries. Morph their span into a folded stack along the flank. The same
// deformed vertices cast the shadow and appear in the water reflection.
function wingShape(mat,side,parent){
 const g=batch()
 function wing(u,v){
    const span=.059+.644*v
    const x=.147+.126*sin(pi*v)-.105*v*v
    const y=.037+.058*sin(v*pi)-.05*v*v-.053*u*u+.04*sin(pi*u)
    const length=(.28+.152*sin(pi*v))*(1-.665*v**5)
    return V(x-length*u,y,side*span)
 }
 const texture=(u,v)=>mix(ivory,pearl,.5*u+.1*v)
 const face=n=>n.y<0?n.negate():n
 g.patch(12,21,wing,texture,K.bird,false,face)
 for(let j=0;j<21;j++){
   const v=(j+.4)/21
   const base=wing(.519,v),tip=wing(1,v)
   tip.x-=.095+.091*sin(pi*v)
   tip.y-=.024
   tip.z+=side*(.004+.109*v*v)
   let tint=j<14?ink:pearl
   g.patch(4,6,(u,f)=>{
     const p=base.clone().lerp(tip,f)
     p.y+=.012*sin(f*pi)-.006*Math.abs(u*2-1)
     p.z+=side*(u-.5)*(.053+.008*sin(f*pi))*(1-.91*f**4)
     return p
   },(u,t)=>mul(tint,.943+.11*cos(j*3.72)-.18*Math.abs(u-.5)+.047*t),K.bird,false,face)
 }
 for(let j=0;j<15;j++){
   const v=(j+.44)/16
   g.patch(3,5,(u,t)=>{
      const p=wing(.104+.834*t,v+.047*(u-.5)*(1-.75*t**4))
      p.y+=.009+.013*sin(pi*u)*sin(pi*t)
      return p
   },(u,t)=>mul(ivory,.984+.049*sin(j)+.031*t-.057*Math.abs(u-.5)),K.bird,false,face)
 }
 const mesh=g.mesh(mat,'鹤羽')
 parent.add(mesh)
 mesh.frustumCulled=false
 const att=mesh.geometry.attributes.position.data
 const rest=att.array.slice(),folded=rest.slice()
 for(let k=0;k<rest.length;k+=12){
    const span=clamp((side*rest[k+2]-.055)/.738)
    const f=clamp((.244-rest[k])/.576)
    const dark=rest[k+6]<.346
    folded[k]=.172-.289*f-.269*span-.068*(dark?1:0)+.022*sin(pi*span)
    folded[k+1]=.103-.111*span-.087*f+.36*(rest[k+1]-.054)-.043*(dark?1:0)
    folded[k+2]=side*(.071+.038*sin(pi*f)+.012*sin(pi*span)-.04*span**3)
    folded[k+3]=.228-.745*f
    folded[k+4]=.784-.931*f
    folded[k+5]=side*.863
 }
 return (spread,beat,sweep)=>{
   const d=att.array
   for(let k=0;k<d.length;k+=12){
      const z=rest[k+2]*side,f=clamp((z-.049)/.748)
      const a=beat-.343*sweep*smooth(.16,.93,f)
      const c=cos(a),s=sin(a),y=rest[k+1]
      const dx=.119*(1-spread)*sin(f*pi)
      d[k]=lerp(folded[k],rest[k]-dx-.064*f*f*sweep,spread)
      d[k+1]=lerp(folded[k+1],y*c+(z-.053)*s,spread)+.146*sin(pi*spread)*f
      d[k+2]=lerp(folded[k+2],side*(.053+(z-.053)*c-y*s),spread)
      d[k+3]=lerp(folded[k+3],rest[k+3],spread)
      d[k+4]=lerp(folded[k+4],rest[k+4]*c+side*rest[k+5]*s,spread)
      d[k+5]=lerp(folded[k+5],rest[k+5]*c-side*rest[k+4]*s,spread)
   }
   att.needsUpdate=true
 }
}
function neckShape(mat,body){
 const neck=batch()
 const rows=20,sides=12
 neck.patch(sides,rows,(u,v)=>V(.026*cos(u*tau),v,.026*sin(u*tau)),
    (u,v)=>mix(ivory,ink,smooth(.14,.536,v)*smooth(-.491,-.344,cos(u*tau))))
 const mesh=neck.mesh(mat,'鹤颈'),head=headShape().mesh(mat,'鹤首')
 body.add(mesh,head)
 const data=mesh.geometry.attributes.position.data
 mesh.frustumCulled=false
 const curve=new T.CubicBezierCurve3(V(.127,.037,0),V(),V(),V())
 const at=V(),tan=V(),right=V(),side=V(),forward=V(0,0,1)
 return (standing,bow,look,nod,preen)=>{
    const a=curve.v1,b=curve.v2,c=curve.v3
    a.set(.223,.056+.093*standing,0)
    b.set(.274,.082,0).lerp(V(.099+.247*bow,.369-.301*bow,.041*look),standing)
    c.set(.426,.098,.0).lerp(V(.201+.181*bow,.443-.621*bow+.023*nod,.062*look),standing)
    if(preen>.001){
       b.lerp(V(.197,.321,.162),preen)
       c.lerp(V(.048,.188,.137),preen)
    }
    head.position.copy(c)
    head.rotation.set(0,-look*.297-2.473*preen,-.061-.896*bow+.04*nod-.887*preen,'YXZ')
    for(let i=0;i<=rows;i++){
       const h=i/rows
       curve.getPoint(h,at);curve.getTangent(h,tan)
       right.crossVectors(tan,forward).normalize()
       side.crossVectors(right,tan).normalize()
       let radius=.022+.034*(1-h)**4+.006*h**8
       for(let k=0;k<=sides;k++){
          const off=(i*(sides+1)+k)*12
          const co=cos(tau*k/sides),si=sin(tau*k/sides)
          const d=data.array
          d[off+3]=right.x*co+side.x*si;d[off+4]=right.y*co+side.y*si;d[off+5]=right.z*co+side.z*si
          d[off]=at.x+radius*d[off+3];d[off+1]=at.y+radius*d[off+4];d[off+2]=at.z+radius*d[off+5]
       }
    }
    data.needsUpdate=true
    return head
 }
}
function legsShape(mat,body,s){
 const femur=batch(),shin=batch(),foot=batch()
 femur.line(V(),V(1),.014,leg,K.bird,7,.009)
 shin.line(V(),V(1),.011,leg,K.bird,7,.0075)
 shin.ell(V(),V(.067,.015,.015),ink)
 for(let j=-1;j<=1;j++)foot.line(V(),V(.076-.012*Math.abs(j),-.006,.034*j),.004,leg,K.bird,5,.001)
 foot.line(V(),V(-.026,-.009,0),.005,leg,K.bird,5,.001)
 const parts=[femur,shin,foot].map(g=>g.mesh(mat,'鹤足'))
 body.add(...parts)
 const hip=V(-.027,-.068,s*.045),joint=V(),toes=V()
 return (ground,walk,stride,drop)=>{
   const phase=walk+(s>0?pi:0)
   toes.set(-.438,-.092,s*.026)
   toes.lerp(V(.059*s*(1-stride)+.084*stride*sin(phase),-.397+.094*stride*Math.max(0,cos(phase))**2+drop,s*.053),ground)
   joint.copy(hip).lerp(toes,.448)
   joint.x-=ground*(.049+.029*stride*cos(phase))
   joint.y+=.024*(1-ground)
   place(parts[0],hip,joint);place(parts[1],joint,toes)
   parts[2].position.copy(toes);parts[2].rotation.z=-pi*(1-ground)+stride*.306*sin(phase)
 }
}
function makeCrane(lake,i){
 const body=torsoShape().mesh(lake.solid,'丹顶鹤')
 body.scale.setScalar([1.113,1.038,.958][i])
 body.userData.kind='鹤';body.frustumCulled=false
 lake.main.add(body)
 const neck=neckShape(lake.solid,body),wings=[1,-1].map(s=>wingShape(lake.solid,s,body)),legs=[1,-1].map(s=>legsShape(lake.solid,body,s))
 const bird={body,i,pos:body.position,scale:body.scale.x,dip:false}
 body.userData.crane=bird
 bird.draw=t=>{
    if(!body.visible)return
    const {spread,ground,beat,sweep,bow,look,nod,preen,walk,stride,pitch,bank,heading}=bird
    body.rotation.set(bank,-heading,pitch,'YZX')
    const head=neck(ground,bow,look,nod,preen)
    for(let side=0;side<2;side++){
       wings[side](spread,beat,sweep)
       legs[side](ground,walk,stride,bird.crouch)
    }
    bird.bill=V(.213,-.011,0).applyQuaternion(head.quaternion).add(head.position)
       .multiplyScalar(bird.scale).applyQuaternion(body.quaternion).add(body.position)
    bird.eye=head.position.clone().multiplyScalar(bird.scale).applyQuaternion(body.quaternion).add(body.position)
 }
 return bird
}

const shoal=[[-2.39,4.884,.24],[-.957,4.192,2.95],[-3.833,4.307,.316]]
const onShore=b=>V(shoal[b.i][0],.353*b.scale,shoal[b.i][1])
function orbit(a,i){
 return V(-13.16*sin(a),1.51+i*.335+.21*cos(a*3)+1.104*smooth(9.36,12.8,Math.abs(13.16*sin(a))),-8.01*cos(a))
}
function cruiseHeading(a){
 return Math.atan2(8.01*sin(a),-13.16*cos(a))
}
function setState(b,mode,t){
 b.mode=mode;b.since=t;b.start=b.pos.clone();b.initial=b.heading
}
function land(b,t){
 if(b.mode==='wade'||b.mode==='landing')return
 setState(b,'landing',t)
 b.goal=onShore(b)
 b.duration=clamp(1.07+b.start.distanceTo(b.goal)/3.76,2.415,5.47)
 b.altitude=b.start.z<2.475?5.86:1.154
 b.to=shoal[b.i][2]
 b.curve=new T.CubicBezierCurve3(b.start,b.start.clone().add(polar(b.initial,2.68)),
     b.goal.clone().add(polar(b.to+pi,2.743,.56)),b.goal)
}
function depart(b,t){
 if(b.mode!=='wade')return
 setState(b,'leap',t)
 b.take=b.heading
 b.duration=4.977
 b.phase=pi+(b.i===2?-.867:b.i===1?.443:-.361)
 b.to=cruiseHeading(b.phase)
 b.goal=orbit(b.phase,b.i)
 b.curve=new T.CubicBezierCurve3(b.start,b.start.clone().add(polar(b.initial,2.164,.614)),
   b.goal.clone().add(polar(b.to+pi,3.024,.52)),b.goal)
}
function animate(b,t,dt,lake){
 const u=t-b.since,i=b.i
 const p=b.pos
 const wingTime=t*6.746+i*1.975
 let yaw=b.heading,pitch=.036,bank=0,ground=0,spread=1,flap=.69
 let bow=0,preen=0,stride=0,crouch=0,look=.088*sin(t*1.874+i)
 const nod=sin(2.17*t+i)
 if(b.mode==='flight'){
   b.phase+=dt*(.173+.021*sin(1.37*b.phase+i))
   p.copy(orbit(b.phase,i))
   yaw=cruiseHeading(b.phase);bank=-.109-.053*sin(2*b.phase)
   flap=.154+.588*smooth(-.492,.562,sin(t*1.47+i))
   p.y+=.036*flap*sin(wingTime-.884)
   if(t>b.next&&lake.world.frost.winter<.07&&b.callAt===Infinity)land(b,t)
 }else if(b.mode==='landing'||b.mode==='leap'){
   const down=b.mode==='landing'
   const f=clamp((u-(down?0:.382))/(b.duration-(down?0:.382)))
   const h=down?1-(1-f)**1.47:f*f*(1.849-.849*f)
   b.curve.getPoint(h,p)
   const v=b.curve.getTangent(h)
   yaw=Math.atan2(v.z,v.x)
   if(down){
     // Stay above roofs while crossing the island, then brake over the water.
     p.y+=b.altitude*smooth(0,.336,h)*smooth(1,.573,h)
     ground=smooth(.517,.941,h)
     spread=1-smooth(.907,1.113,u/b.duration)
     flap=.337+.491*smooth(.728,.91,h)
     pitch=-.104*sin(pi*f)+.166*smooth(.766,.974,h)*spread
     if(u>b.duration){
       const touch=u-b.duration
       if(!b.landed){
         b.landed=true
         lake.ring(p.x,p.z,t,.816)
         lake.actions.fx.burst(t,V(p.x,.01,p.z),'nibble',1.25)
       }
       crouch=.052*sin(pi*clamp(touch/.416))
       p.y-=crouch*b.scale
       if(u>b.duration+.554){
          setState(b,'wade',t);b.next=t+13.5+i*1.43;b.landed=false
       }
     }
   }else{
     crouch=.081*smooth(.0,.238,u)*smooth(.57,.274,u)
     p.y+=1.21*smooth(.364,1.631,u)*smooth(1,.562,f)-crouch*b.scale
     ground=1-smooth(.521,1.273,u)
     spread=smooth(.097,.631,u)
     pitch=.217*smooth(0,.716,u)*smooth(2.24,.663,u)
     flap=.884
     if(u>=.372&&u-dt<.372)lake.ring(p.x,p.z,t,.76)
     if(f>=1){setState(b,'flight',t);b.next=t+15.67+i*4.172}
   }
 }else{
   const cycle=(u+.37*i)%11.32
   const seconds=clamp(cycle-3.48,0,2.47)
   stride=smooth(3.48,3.82,cycle)*smooth(5.95,5.59,cycle)
   b.walk+=stride*dt*6.58
   const step=clamp(seconds/2.47)
   const sign=Math.floor((u+.37*i)/11.32)%2===0?1:-1
   const d=.589*smooth(0,1,step)
   const [x,z,angle]=shoal[i]
   const movement=sign>0?d:.589-d
   p.x=x+movement*cos(angle);p.z=z+movement*sin(angle)
   p.y=(.353+.008*cos(2*b.walk)*stride+.0027*sin(3*t+i))*b.scale
   yaw=angle+(sign>0?0:pi)
   spread=.296*smooth(5.91,6.572,cycle)*smooth(7.27,6.546,cycle)
   ground=1;flap=.328
   bow=smooth(.63,1.603,cycle)*smooth(2.951,2.317,cycle)
   preen=smooth(7.437,8.61,cycle)*smooth(10.817,9.746,cycle)
   look=.594*sin(1.749*t+i)*(1-bow)
   pitch=-.063*bow-.013*stride*cos(2*b.walk)
   if(bow>.937&&!b.dip){
     const reach=.494*b.scale
     lake.ring(p.x+reach*cos(b.heading),p.z+reach*sin(b.heading),t,.442)
     b.dip=true
   }
   if(bow<.12)b.dip=false
   if(stride>.29&&Math.floor(b.walk/pi)!==b.lastFoot){
      b.lastFoot=Math.floor(b.walk/pi)
      lake.ring(p.x+.088*cos(b.heading),p.z+.088*sin(b.heading),t,.261)
   }
   if(t>b.next)depart(b,t)
 }
 b.heading+=clamp(vectorAngle(b.heading,yaw),-dt*2.789,dt*2.789)
 b.ground=ease(b.ground,ground,11.34,dt)
 b.spread=ease(b.spread,spread,12.67,dt)
 Object.assign(b,{pitch,bank,bow,preen,look,nod,stride,crouch,beat:.116+flap*sin(wingTime),sweep:flap*cos(wingTime)})
}
export function cranes(lake){
 const group=lake.craneFlock=[0,1,2].map(i=>makeCrane(lake,i))
 lake.cranes=group.map(b=>b.body)
 lake.resetCranes=()=>{
    for(let b of group){
       const i=b.i,phase=-.24-.21*(i-1)
       b.pos.copy(i?orbit(phase,i):onShore(b))
       b.heading=i?cruiseHeading(phase):shoal[i][2]
       Object.assign(b,{ground:i?0:1,spread:i?1:0,walk:0,lastFoot:-1,dip:false,landed:false,
         phase,next:[11.882,14.32,23.73][i],departing:false,absent:false,bow:0,preen:0,pitch:0,look:0,bank:0,nod:0,
         beat:0,sweep:0,stride:0,crouch:0,callAt:Infinity})
       setState(b,i?'flight':'wade',0)
    }
 }
 lake.resetCranes()
 lake.callBirds=(time,single=null)=>{
   if(lake.world.frost.winter>.126)return 'away'
   const birds=single?[single]:group
   const atRest=birds.every(b=>b.mode==='wade')
   for(let b of birds){
      if(atRest){depart(b,time);b.callAt=Infinity}
      else if(b.mode==='wade')b.next=time+18.1
      else if(b.mode==='flight')b.callAt=time+(single?0:b.i*.515)
      else if(b.mode==='leap')b.callAt=Math.max(time,b.since+1.314)
   }
   return atRest?'leap':'come'
 }
 lake.flushBirds=(x,z,t,r)=>{
   for(let b of group)if(Math.hypot(b.pos.x-x,b.pos.z-z)<r)depart(b,t)
 }
 lake.flightStep=(t,dt,w)=>{
   for(let b of group){
     if(w[3]>.036){
        if(!b.departing){
           b.departing=true;b.pauseAt=t;b.callAt=Infinity;b.landed=false
           b.from=b.pos.clone();b.out=b.heading
        }
        const k=smooth(.036,.784,w[3])
        b.pos.copy(b.from).add(polar(b.out,6.822*k,9.421*k))
        b.ground=ease(b.ground,0,7,dt);b.spread=ease(b.spread,1,9,dt)
        b.bow=ease(b.bow,0,8,dt);b.preen=ease(b.preen,0,8,dt)
        b.pitch=.212;b.beat=.84*sin(7.59*t+b.i)
        if(w[3]>.816&&!b.absent){
           b.absent=true
           b.from=onShore(b);b.out=shoal[b.i][2]+pi
           b.heading=shoal[b.i][2]
        }
        if(b.absent){
           b.pitch=-.09
           b.ground=smooth(.311,.061,w[3])
           b.spread=smooth(.036,.181,w[3])
        }
     }else{
       if(b.departing){
          b.departing=false
          b.since+=t-b.pauseAt;b.next+=t-b.pauseAt
          if(b.absent){
             b.absent=false
             b.pos.copy(onShore(b))
             b.heading=shoal[b.i][2];b.ground=1;b.spread=0
             setState(b,'wade',t)
             b.next=t+12+3.17*b.i
          }
       }
       if(t>=b.callAt){b.callAt=Infinity;land(b,t)}
       animate(b,t,dt,lake)
     }
   }
 }
 lake.dynamic.push((t,cam,w)=>{
    for(let b of group){
      b.body.visible=w[3]<.724
      b.body.scale.setScalar(b.scale*smooth(.729,.468,w[3]))
      b.draw(t)
    }
 })
}
