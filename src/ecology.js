import {V,T,up,pi,tau,sin,cos,polar,mix,mul,rgb,times,clamp,smooth,lerp,randFactory} from './math.js'
import {Batch,K} from './geo.js'
import {leaf,littleTree} from './garden.js'
import {bindStems} from './blooms.js'
import {height,plantable,edge} from './land.js'

const palette=[0x758f3e,0x667e28,0x81a242,0x739436,0x578034,0x617644]
function banks(add){
 const wood=new Batch(),tips=new Batch(),r=randFactory(740333)
 // Small flowering trees on the bell island and a second garden behind the tea room.
 littleTree(wood,tips,-10.596,.296,-1.61,2.966,.875,-.568,.742,1.046)
 littleTree(wood,tips,-8.661,.416,-1.793,1.688,.625,.157,2.45,.909)
 littleTree(wood,tips,8.185,.437,-2.117,2.847,.852,-.579,1.633,.913)
 littleTree(wood,tips,10.719,.343,-2.004,2.314,.633,.601,1.283,.97)
 for(let [x,z,radius,h,n] of [[-10.824,-.442,.328,1.073,5],[-8.71,-1.887,.328,1.467,4],
    [11.07,-.713,.38,2.116,8],[7.708,-1.828,.47,2.154,9],[8.644,-2.518,.271,2.69,8],[-10.43,-2.044,.42,1.659,6]]){
   times(n,i=>{
     let pos=V(x,.142,z).add(polar(i*2.4,r(.0,radius)))
     let a=r(0,tau),size=h*r(.67,1.27)
     const at=t=>{
       let p=pos.clone().add(polar(a,size*(.176*t+.106*t*t),size*t))
       if(p.x>7.836&&p.x<11.13&&p.z< -1.183)p.z=Math.min(p.z,-2.217)
       return p
     }
     for(let j=0;j<8;j++){
       let p=at(j/8),q=at((j+1)/8),w=.0188-.00146*j
       wood.line(p,q,w,rgb(0x788141),K.evergreen,7,w-.0016)
       wood.line(p,p.clone().lerp(q,.034),w*1.177,rgb(0xc1b879),K.evergreen,7)
       if(j<3)continue
       let az=(j%2?pi:0)+a+j*.479
       let top=q.clone().add(polar(az,r(.187,.347),r(.08,.229)))
       wood.line(q,top,.006,rgb(0x513f22),K.twig,4,.002)
       times(8,k=>{
         let l=r(.116,.325)
         let pt=top.clone().lerp(q,k/11)
         leaf(tips,pt,az+(k%2?-.91:.86)*r(.54,1.47),r(-1.116,.644),l,l*.182,
           rgb(palette[(k+j)%6],r(.746,1.279)),K.evergreen,r(-.418,.48),r(),.171)
       })
     }
   })
 }
 // Low azaleas around the otherwise bare edges of the new islands.
 for(let [x,z,d] of [[-9.61,-.98,1.46],[9.37,-.926,1.821]]){
    times(175,i=>{
       let a=2.4*i,d1=d*r(.826,1.176)
       let p=V(x+cos(a)*d1,.237,z+sin(a)*d1)
       if(x<0&&p.x>-8.85&&Math.abs(p.z+.43)<.61)return
       if(x>0&&(p.z>-.212||p.x>7.821&&p.x<10.987&&p.z> -2.123))return
       if(x>0&&p.z< -2.556)return
       const mid=p.clone().add(V(r(-.17,.17),r(.195,.456),r(-.17,.17)))
       wood.line(p,mid,.011,rgb(0x433328),K.twig,4,.003)
       times(11,j=>{
         let l=r(.114,.241)
         leaf(tips,mid.clone().lerp(p,j*.059),a+2.4*j,r(-.27,1.014),l,l*.42,rgb(palette[(j+i)%6],r(.761,1.084)))
       })
    })
 }
 add(wood,'竹径');add(tips,'竹影')
}
function flower(g,pos,size,normal,st,colour,n,tag,center){
 const u=V(0,0,1).cross(normal).normalize(),v=normal.clone().cross(u)
 const start=pos.clone().addScaledVector(normal,.005)
 const c=rgb(colour),inset=mul(c,.634)
 const core=g.v(start,normal,center,tag,st,0)
 for(let j=0;j<n;j++){
   let angle=j*tau/n+st*4
   let f=u.clone().multiplyScalar(cos(angle)).addScaledVector(v,sin(angle)),side=normal.clone().cross(f)
   const petal=(t,b,h,tint)=>{
      const p=pos.clone().addScaledVector(f,size*t).addScaledVector(side,size*b).addScaledVector(normal,size*h)
      const no=normal.clone().addScaledVector(f,-.47*t).addScaledVector(side,.311*b).normalize()
      return g.v(p,no,tint,tag,st,t)
   }
   const w=n>6?.274:.481
   const idx=petal(.196,0,.0,center)
   petal(.46,-w*.91,.115,inset);petal(.861,-w*.766,.28,c);petal(1,.0,.271,mul(c,1.124))
   petal(.861,w*.723,.293,c);petal(.494,w,.116,inset);petal(.763,.0,.067,c)
   g.quad(idx,idx+1,idx+2,idx+6)
   g.quad(idx+2,idx+3,idx+4,idx+6)
   g.quad(idx+6,idx+4,idx+5,idx)
   g.tri(core,idx,core+1+7*((j+1)%n))
 }
}

function seasons(lake,add){
 const spring=new Batch(),summer=new Batch(),r=randFactory(314154)
 const yellow=rgb(0xffb320)
 // The same end points used by the foliated branches bear clusters of blossoms.
 for(const mesh of lake.main.children){
   if(!['松冠','竹影','疏林'].includes(mesh.name))continue
   let p=mesh.geometry.attributes.position
   let count=mesh.name==='松冠'?564:mesh.name==='竹影'?308:279
   for(let j=0;j<count;j++){
     let i=Math.floor(r(0,p.count))
     let a=V().fromBufferAttribute(p,i).multiply(mesh.scale).add(mesh.position)
     if(a.y<.479||a.y<1.65&&a.x<0&&a.x> -5.7)continue
     const tint=[0xff9db4,0xffc4ca,0xffd4d7,0xff7c95,0xffdcdd,0xffcad5][j%6]
     let size=r(.033,.084)
     const normal=polar(r(0,tau),r(.1,1.),r(.161,1)).normalize()
     flower(spring,a,size,normal,r(.001,.983),tint,5,K.peach,rgb(0xff673d))
     if(j%3===0)flower(spring,a.clone().addScaledVector(up,size*.79),size*.724,normal,r(.001,.991),0xffe3e3,5,K.peach,yellow)
   }
 }
 // Masses of field flowers with curved stems. Avoid the stone path and boulders.
 const gardens=[[-1.41,1.62,.874,61],[-.886,2.472,.556,28],[1.533,2.646,.621,35],
   [2.711,2.34,.583,45],[3.229,1.69,.518,29],[-4.668,1.664,.852,38],
   [-2.513,2.623,.653,35],[4.421,1.716,.712,21],[2.121,-2.032,.67,32],
   [-3.478,-1.744,1.049,51],[-1.422,-2.238,.74,22],[-3.96,.981,.44,26],
   [4.426,-1.062,.628,33],[.172,1.053,.47,18],[-1.272,.562,.467,21]]
 const heads=[],stems=[]
 for(let [cx,cz,radius,n] of gardens){
   for(let j=0;j<n;j++){
     const a=r(0,tau),q=r(.14,radius)
     const x=cx+cos(a)*q,z=cz+sin(a)*q
     if(!plantable(x,z)||edge(x,z)<.056)continue
     const y=height(x,z)
     if(y<.094)continue
     let floor=lake.world.ground(x,z)
     if(floor-y>.313)continue
     const pos=V(x,y-.061,z),h=r(.295,.695)
     const top=pos.clone().add(polar(a,r(.036,.197),h))
     const id=r(.005,.977),type=j%7
     const tint=[0xffdb40,0xffe5cc,0xf55382,0xfa8158,0xb58cee,0xfff5ef,0xffab23][type]
     let s=r(.049,.094),normal=V(r(-.62,.62),r(.46,1),r(-.241,1.15)).normalize()
     const first=summer.n
     summer.tube([pos,pos.clone().lerp(top,.57).addScaledVector(up,.029),top],[.0056,.004,.003],rgb(0x5d8528),K.summer,3)
     for(let i=first;i<summer.n;i++){summer.data[i*12+10]=id;summer.data[i*12+11]=clamp((summer.data[i*12+1]-pos.y)/h)}
     for(let i=0;i<2;i++)leaf(summer,pos.clone().lerp(top,.37+.23*i),a+pi*i,r(.23,.859),s*2.31,s*.73,rgb(0x718e35),K.summer,0,id,.143)
     flower(summer,top,s,normal,id,tint,type===0||type===5?9:6,K.summer,type===0?rgb(0x80352a):yellow)
     heads.push(top)
     stems.push({root:pos,tip:top,first,end:summer.n,key:id,size:s})
   }
 }
 const buds=add(spring,'春花'),daisies=add(summer,'夏花')
 bindStems(daisies,stems)
 lake.summerStems=stems
 lake.dynamic.push((t,c,w)=>{
    buds.visible=w[0]>.006
    daisies.visible=w[1]>.006
 })
 return heads
}

// Wings are real folded surfaces. detail.y encodes the side and family of wing
// for the pair of hinge rotations in surface.vert.glsl.
function bugBody(kind,variant){
 const g=new Batch(K.bug),ink=rgb(0x25201c),white=rgb(0xfff3c2)
 const butterfly=kind==='蝶',bee=kind==='蜂'
 const paint=rgb([0xe09a4f,0x65b4c5,0xf3daa1,0xcf83a3][variant%4])
 const body=bee?rgb(0xd69c41):butterfly?ink:rgb(variant?0xbc5733:0x437c86)
 if(bee){
   g.ell(V(),V(.057,.033,.03),body,K.bug,12,7)
   for(let j=0;j<3;j++)g.ell(V(-.032+.024*j,0,0),V(.009,j?.034:.029,j?.032:.028),ink,K.bug,8,6)
   g.ell(V(.034,0,0),V(.026,.031,.027),rgb(0x86532c))
 }else{
   g.line(V(.036,0,0),V(butterfly?-.068:-.168,0,0),butterfly?.014:.013,body,K.bug,7,.006,true)
   g.ell(V(.013,0,0),V(.034,.016,.017),body)
   if(!butterfly)times(8,j=>g.ell(V(-.033-.016*j,0,0),V(.003,.011-.0004*j,.011-.0004*j),ink,K.bug,5,4))
 }
 g.ell(V(bee?.058:.046,.005,0),bee?.023:.017,ink)
 for(let s of [-1,1]){
    if(butterfly||bee){
      g.line(V(.045,.01,s*.009),V(.08,.036,s*.022),.0019,ink,K.bug,4,.001)
    }else g.ell(V(.045,.008,s*.012),.011,rgb(0x302928))
    times(3,j=>g.line(V(.021-j*.016,0,0),V(.037-j*.034,-.025,s*.017),.0018,ink,K.bug,3,.001))
    for(let upper of [false,true]){
      let width=butterfly?(upper?.057:.052):bee?.023:.018
      let length=butterfly?(upper?.158:.135):bee?.091:.171
      let step=butterfly?2:bee?5:3
      g.patch(8,12,(u,t)=>{
        let x=width*(2*u-1)*(Math.max(0,sin(pi*t))**.521)
        if(butterfly)x+=upper?.014+.067*t:-.012-.077*t
        else x+=bee?.011-(upper?.014:.061)*t:upper?.023+.016*t:-.011-.037*t
        return V(x,.008+.012*sin(pi*t)-.009*(2*u-1)**2,s*(.009+t*length))
      },(u,t)=>{
        if(bee)return mix(rgb(0xe9f6e8),rgb(0xb4bcab),u)
        if(!butterfly)return t>.84&&u>.55?body:mix(rgb(0xb1dde0),rgb(0xfff5d1),t**.45)
        const mark=Math.hypot((u-.5)*.577,(t-.72))
        if(t>.923&&u>.11&&u<.86)return white
        if(t>.819||u<.123||u>.877||mark<.088)return ink
        return mix(paint,white,.113+.39*t)
      },K.bug,false,n=>n.y<0?n.negate():n,(u,t)=>[s*step,t])
    }
 }
 return g
}
function insects(lake,heads){
 const r=randFactory(26291),swarm=lake.insects=[]
 const counts=lake.quality===0?[9,5,5]:[18,9,12]
 const perches=heads.filter(p=>lake.world.ground(p.x,p.z)<p.y-.094)
 const used=[]
 // Distribute the animals across the beds. Bees and butterflies share flowers,
 // dragonflies have their own routes just above the lotus leaves.
 for(let [idx,name] of ['蝶','蜻蜓','蜂'].entries()){
   const variants=idx===0?4:idx===1?2:1
   const proto=Array.from({length:variants},(_,i)=>bugBody(name,i).mesh(lake.solid,name))
   times(counts[idx],j=>{
     const mesh=proto[j%variants].clone()
     mesh.material=new T.ShaderMaterial({
       vertexShader:lake.solid.vertexShader,fragmentShader:lake.solid.fragmentShader,side:T.DoubleSide,
       uniforms:{...lake.u,resting:{value:0},flap:{value:r(0,tau)}}
     })
     lake.main.add(mesh)
     const pool=idx===1?lake.blooms.map(b=>b.p):perches
     let p=pool[(j*73+idx*7)%pool.length]
     let score=-1
     for(let k=0;k<21;k++){
       const q=pool[Math.floor(r()*pool.length)]
       let d=used.reduce((best,h)=>Math.min(best,q.distanceToSquared(h)),2.97)
       if(d>score){p=q;score=d}
     }
     used.push(p)
     let near=pool.filter(q=>q!==p&&q.distanceTo(p)<(idx===1?2.35:1.475)&&q.distanceTo(p)>.413)
     if(!near.length)near=[p]
     const a={mesh,p,near,idx,j,phase:r(0,tau),spin:r(.79,1.371),size:r(.778,1.057),key:r(.07,.87),
       pos:V(),vel:V(),aim:V(),acc:V()}
     mesh.userData.insect=a
     swarm.push(a)
   })
 }
 let call=0,avoidUntil=-1
 const sight=V(),gatherPoint=V()
 const activity=(a,w)=>smooth(a.key-.069,a.key+.069,w[1]+(a.idx===0?w[0]*.299:0))
 lake.forgetInsects=()=>{
   call=0;avoidUntil=-1
   for(let a of swarm){
     a.visit=null;a.lift=-100;a.fold=0;a.yaw=a.phase;a.vel.set(0,0,0)
     a.pos.copy(a.p).add(polar(a.phase,.162,.35+.181*sin(a.phase)))
     a.mesh.position.copy(a.pos)
   }
 }
 lake.forgetInsects()
 lake.scatter=(p,t,radius=1.3,single=null)=>{
    let n=0
    for(let a of swarm){
       if(!a.mesh.visible||a!==single&&a.pos.distanceToSquared(p)>radius*radius)continue
       a.visit=null;a.lift=t
       a.away=Math.atan2(a.pos.z-p.z,a.pos.x-p.x)+(a===single?a.phase:.236*sin(a.phase))
       n++
    }
    return n
 }
 lake.gather=(p,t)=>{
   const pond=p.y<.226
   const plants=pond?lake.blooms.map(b=>b.p):perches
   const spots=plants.filter(q=>q.distanceToSquared(p)<(pond?6.76:3.4225))
     .sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p))
   const assigned=[],w=lake.actions.tour?lake.actions.palette(t):lake.actions.weights||[0,1,0,0]
   const n=(w[1]<.5||lake.quality===0)?3:5
   const chosen=[]
   call++
   sight.copy(lake.u.eye.value)
   gatherPoint.copy(p)
   avoidUntil=t+7.841
   for(let a of swarm)a.visit=null
   const camera=lake.camera
   const projected=q=>q.clone().project(camera).multiply(V(camera.right,camera.top,0))
   // One visitor per blossom, and room between the projected silhouettes,
   // even when the camera is almost horizontal.
   for(let q of spots){
      if(chosen.length>=n)break
      let uv=projected(q)
      if(assigned.some(h=>h.q.distanceToSquared(q)<.254||h.uv.distanceToSquared(uv)<.175))continue
      const who=swarm.filter(a=>activity(a,w)>.17&&!chosen.includes(a)&&
         a.pos.distanceTo(q)<4.52&&(pond||a.idx!==1))
      const cost=a=>a.pos.distanceTo(q)+(pond&&a.idx!==1?.68:0)+.116*sin(a.phase+call)
      who.sort((a,b)=>cost(a)-cost(b))
      if(!who.length)continue
      let a=who[0],delay=chosen.length*.246
      let arrival=t+delay+clamp(a.pos.distanceTo(q)/1.222,.66,2.96)
      a.visit={q,at:t+delay,arrival,leave:arrival+1.31+.4*(chosen.length%3),id:call}
      a.lift=-100
      assigned.push({q,uv});chosen.push(a)
   }
   return chosen.length
 }
 function goal(a,t,quiet){
    const {p,near,idx,j,phase,spin,aim}=a
    const period=idx===1?5.6:idx===2?3.84:6.867
    let cycle=(phase+t*spin)/period
    const step=Math.floor(cycle),u=cycle-step
    const place=n=>n%2===0?p:near[(Math.floor(n/2)*7+j)%near.length]
    const from=place(step),to=place(step+1)
    const fly=smooth(.07,.26,u)*smooth(.793,.561,u)*(1-.958*quiet)
    const b=phase+t*spin
    const radius=idx===1?.626:idx===2?.193:.339
    aim.copy(from).lerp(to,smooth(.089,.769,u))
    aim.x+=fly*radius*cos(b*1.805)
    aim.z+=fly*radius*sin(b*1.39)
    aim.y+=.042+fly*((idx===2?.257:idx===1?.34:.47)+.139*sin(3.08*b))
    let perch=1-fly
    if(a.visit){
       const {at,q,arrival,leave}=a.visit
       if(t>=leave)a.visit=null
       else if(t>=at){
          let flight=smooth(arrival-.06,arrival-.731,t)
          const swirl=flight*(idx===2?.187:.344)
          aim.copy(q)
          aim.x+=swirl*cos(phase+2.14*t)
          aim.z+=swirl*sin(phase+2.14*t)
          aim.y+=.039+flight*(.498+.122*sin(phase+t*4.13))
          perch=1-flight
       }
    }
    if(t-a.lift<1.51){
       const f=smooth(1.51,.58,t-a.lift)
       aim.x=lerp(aim.x,a.pos.x+.73*cos(a.away),f)
       aim.z=lerp(aim.z,a.pos.z+.73*sin(a.away),f)
       aim.y=lerp(aim.y,p.y+.744+.125*cos(5*b),f)
       perch=0
    }
    if(perch>.82){
       // Follow the moving flower head, even in the rain.
       if(idx!==1){
         const wag=.024*(sin(1.6*t+aim.x*2+sin(aim.z*3-t*.84))+.37*sin(3.9*t+4*aim.z+aim.x))
         aim.x+=wag;aim.y+=.37*wag;aim.z+=.4*wag
       }
       aim.y+=.004*cos(t*3.08+phase)
    }
    a.perch=perch
 }
 lake.insectStep=(t,dt,w,dusk,gust)=>{
   if(w[1]<=0&&w[0]<=0)return
   const quiet=clamp(.993*dusk+.92*gust)
   const active=[]
   for(let a of swarm){
     if(activity(a,w)<.042)continue
     goal(a,t,quiet)
     a.acc.set(0,0,0)
     active.push(a)
   }
   // Avoidance acts on velocity. No relocation, including on repeated calls.
   for(let i=0;i<active.length;i++){
      const a=active[i]
      for(let j=i+1;j<active.length;j++){
         const b=active[j],dx=a.pos.x-b.pos.x,dy=a.pos.y-b.pos.y,dz=a.pos.z-b.pos.z
         const d2=dx*dx+dy*dy+dz*dz
         if(d2>4.87)continue
         // Two animals directly behind each other can be physically far
         // apart. Steer them past each other in the plane of the flower view.
         if(t<avoidUntil&&(a.visit||b.visit||a.pos.distanceToSquared(gatherPoint)<6.25)){
            const depth=dx*sight.x+dy*sight.y+dz*sight.z
            const u=dx-sight.x*depth,v=dy-sight.y*depth,w=dz-sight.z*depth
            const gap=Math.sqrt(.000003+u*u+v*v+w*w)
            const closing=((b.vel.x-a.vel.x)*u+(b.vel.y-a.vel.y)*v+(b.vel.z-a.vel.z)*w)/gap
            const force=(2.197*smooth(.343,.138,gap)+Math.max(0,closing)*smooth(.529,.249,gap)*.681)/gap
            const a1=force*(a.visit&&!b.visit?.147:1),b1=force*(b.visit&&!a.visit?.147:1)
            a.acc.x+=u*a1;a.acc.y+=v*a1;a.acc.z+=w*a1
            b.acc.x-=u*b1;b.acc.y-=v*b1;b.acc.z-=w*b1
         }
         if(d2>.36)continue
         const d=Math.sqrt(Math.max(.00001,d2)),gap=.395+((a.idx===0||b.idx===0)?.109:0)
         const power=smooth(gap,.184,d)*2.124/d
         const ar=power*(a.visit&&!b.visit?.195:1),br=power*(!a.visit&&b.visit?.195:1)
         a.acc.x+=dx*ar;a.acc.y+=dy*ar;a.acc.z+=dz*ar
         b.acc.x-=dx*br;b.acc.y-=dy*br;b.acc.z-=dz*br
      }
   }
   for(let a of active){
     let {aim,pos,vel,acc,idx}=a
     const near=pos.distanceTo(aim)
     const max=idx===1?1.965:idx===2?1.27:1.474
     aim.sub(pos).multiplyScalar(4.98).clampLength(0,max)
     aim.add(acc).clampLength(0,max*1.23)
     vel.lerp(aim,1-Math.exp(-dt*(idx===1?13.6:9.45)))
     pos.addScaledVector(vel,dt)
     pos.y=Math.max(.036,pos.y)
     const theta=Math.atan2(-vel.z,vel.x)-a.yaw
     a.yaw+=Math.atan2(sin(theta),cos(theta))*smooth(.016,.309,Math.hypot(vel.x,vel.z))*(1-Math.exp(-dt*7.44))
     const landed=a.perch*smooth(.206,.056,near)*smooth(.44,.127,vel.length())
     a.fold=lerp(a.fold,landed,1-Math.exp(-dt*8.306))
   }
 }
 lake.dynamic.push((t,cam,w)=>{
   for(let a of swarm){
      const {mesh,idx,size,j,fold}=a
      const fade=activity(a,w)
      mesh.visible=fade>.054&&w[3]<.643
      if(!mesh.visible)continue
      mesh.position.copy(a.pos)
      mesh.scale.setScalar(size*fade*(idx===2?.926:1))
      mesh.rotation.set((1-fold)*.211*sin(t*3.6+j),a.yaw,.152*sin(t*3.13+a.phase)*(1-fold)-.141*fold,'YXZ')
      mesh.material.uniforms.resting.value=a.fold
   }
 })
}
export function ecology(lake,add){
   banks(add)
   const heads=seasons(lake,add)
   insects(lake,heads)
   lake.flowers=heads
}
