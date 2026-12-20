// Rigid-body simulation. The same fixed 120 Hz clock is used for interaction
// and offline film export. Distances, masses, impulses use m, kg, N·s.
import {World,Vec3,Body,Box,Sphere,Plane,Heightfield,Material,ContactMaterial,
        SAPBroadphase,HingeConstraint,PointToPointConstraint} from 'cannon-es'
import {V,pi,sin,cos,lerp,clamp,smooth} from './math.js'
import {tower,tea,archTop,spanA,spanB,bridgeZ,walkway,bellPin} from './architecture.js'
import {hub,gate} from './mill.js'
import {pavilion} from './pavilion.js'
import {FreezeField} from './freeze.js'

export const Hz=120, dt=1/Hz, gravity=9.81
const v=(x=0,y=0,z=0)=>new Vec3(x,y,z), cp=p=>v(p.x,p.y,p.z)
const GROUND=1, PROP=2, HULL=4, ICE=8, BELL=16, MILL=32
export const liquidLevel=0
// The point on the surface is the first intended contact. Match Cannon's
// semi-implicit integrator including air damping for aiming and release.
const air=Math.pow(1-.047,dt)
export function castArc(start,target,r,speed=1,skip=false){
 const dx=target.x-start.x,dz=target.z-start.z
 const range=Math.hypot(dx,dz)
 const flight=clamp((skip?.35+.04*range:.59+.059*range)/speed,.295,1.13)
 const frames=Math.round(flight*Hz),duration=frames*dt
 const factor=k=>dt*air*(1-air**k)/(1-air)
 const drop=k=>gravity*dt*(k*dt-factor(k))/(1-air)
 const gain=factor(frames)
 const velocity=V(dx/gain,(Math.max(target.y,0)+r-start.y+drop(frames))/gain,dz/gain)
 const at=f=>start.clone().addScaledVector(velocity,factor(frames*f)).addScaledVector(V(0,-1,0),drop(frames*f))
 return {start,velocity,at,duration,skip}
}
const landNames=new Set(['苔岸','层岩','石径','钟屿','溪石','汀石','玲珑石'])

// Rasterise the visible rock and soil triangles to a 6.25 cm collision grid.
// The arch, decks and buildings use separate solid volumes to retain air gaps.
export function sampleBank(meshes){
 const step=1/16,w=12/step,d=4.5/step
 const field=Array.from({length:2*w+1},()=>new Float32Array(2*d+1).fill(-1.48))
 for(let mesh of meshes){
   if(!landNames.has(mesh.name))continue
   const g=mesh.geometry,p=g.attributes.position,indices=g.index.array
   for(let i=0;i<indices.length;i+=3){
     let a=indices[i],b=indices[i+1],c=indices[i+2]
     const h0=p.getY(a),h1=p.getY(b),h2=p.getY(c)
     if(Math.max(h0,h1,h2)<-.083)continue
     const x0=w+p.getX(a)/step,z0=d-p.getZ(a)/step,x1=w+p.getX(b)/step,z1=d-p.getZ(b)/step,x2=w+p.getX(c)/step,z2=d-p.getZ(c)/step
     const dx=x1-x0,dz=z1-z0,ex=x2-x0,ez=z2-z0,det=dx*ez-dz*ex
     if(Math.abs(det)<.00001)continue
     let xa=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),xb=Math.min(w*2,Math.floor(Math.max(x0,x1,x2)))
     let za=Math.max(0,Math.ceil(Math.min(z0,z1,z2))),zb=Math.min(d*2,Math.floor(Math.max(z0,z1,z2)))
     for(let x=xa;x<=xb;x++)for(let z=za;z<=zb;z++){
       const k=((x-x0)*ez-(z-z0)*ex)/det,j=((z-z0)*dx-(x-x0)*dz)/det
       if(k>=-1e-5&&j>=-1e-5&&k+j<=1.00001)field[x][z]=Math.max(field[x][z],h0+k*(h1-h0)+j*(h2-h0))
     }
   }
 }
 return {step,field,w,d}
}

export class GardenWorld {
 constructor(bank){
   this.bank=bank
   this.frost=new FreezeField(bank)
   this.onEvent=()=>{}
   this.onStep=()=>{}
   this.onSpawn=()=>{}
   this.onRemove=()=>{}
   this.items=[]
   this.reset()
 }
 ground(x,z){
   const {field,w,d,step}=this.bank
   return field[Math.round(w+x/step)]?.[Math.round(d-z/step)]??-1.48
 }
 reset(){
   for(let item of this.items)this.onRemove(item)
   this.items=[];this.tick=0;this.cold=false;this.drag=null
   this.frost.reset()
   this.planeActive=false
   const world=this.world=new World({gravity:v(0,-gravity,0),allowSleep:true})
   world.broadphase=new SAPBroadphase(world)
   world.broadphase.axisIndex=0
   world.solver.iterations=12
   world.solver.tolerance=1e-6
   const mat=this.mats={}
   for(let name of ['ice','shore','fruit','snow','pebble','wood','light','man'])mat[name]=new Material(name)
   function pair(a,b,friction,restitution){
     world.addContactMaterial(new ContactMaterial(mat[a],mat[b],{
       friction,restitution,contactEquationStiffness:1.4e7,contactEquationRelaxation:3
     }))
   }
   for(let [a,mu,e,slip,bounce] of [
     ['man',.86,.046,.106,.036],['snow',.71,.068,.046,.206],['fruit',.532,.291,.081,.274],
     ['pebble',.43,.416,.022,.474],['light',.77,.047,.226,.067]]){
     pair(a,'shore',mu,e);pair(a,'ice',slip,bounce);pair(a,'wood',mu*.76,e*.766)
     pair(a,a,mu*.64,.286)
   }
   pair('snow','man',.239,.321);pair('fruit','snow',.351,.216);pair('pebble','fruit',.306,.371)
   const {step,field,w,d}=this.bank
   this.bankBody=this.fixed(new Heightfield(field,{elementSize:step}),v(-w*step,0,d*step))
   this.bankBody.quaternion.setFromEuler(-pi/2,0,0)
   this.ice=new Body({mass:0,shape:new Plane(),material:mat.ice,collisionFilterGroup:ICE,collisionFilterMask:PROP})
   this.ice.quaternion.setFromEuler(-pi/2,0,0)
   this.foundations()
   const pin=this.fixed(new Sphere(.033),cp(bellPin))
   pin.collisionFilterMask=0
   const bell=this.bell=new Body({mass:21,shape:new Sphere(.225),material:mat.wood,position:cp(bellPin),
      collisionFilterGroup:BELL,collisionFilterMask:PROP,angularDamping:.438,linearDamping:.18,allowSleep:false})
   bell.position.y-=.416
   world.addBody(bell)
   this.hinge=new HingeConstraint(pin,bell,{pivotA:v(),pivotB:v(0,.416,0),axisA:v(0,0,1),axisB:v(0,0,1),collideConnected:false})
   world.addConstraint(this.hinge)
   this.bellTime=-100
   this.bellSide=1
   const axle=this.fixed(new Sphere(.04),cp(hub));axle.collisionFilterMask=0
   const mill=this.mill=new Body({mass:43,position:cp(hub),material:mat.wood,
      angularDamping:.337,linearDamping:.41,allowSleep:false,
      collisionFilterGroup:MILL,collisionFilterMask:PROP})
   // Sparse paddles form the actual contact surface. Use an empty interior.
   for(let i=0;i<12;i++){
     const a=i*pi/6
     mill.addShape(new Sphere(.184),v(.654*cos(a),.654*sin(a),0))
   }
   world.addBody(mill)
   this.millJoint=new HingeConstraint(axle,mill,{pivotA:v(),pivotB:v(),axisA:v(0,0,1),axisB:v(0,0,1),collideConnected:false})
   world.addConstraint(this.millJoint)
   this.wind=0;this.flow=true;this.flowAmount=1;this.pour=-1
   this.gateBlock=undefined
   this.blockGate(true)
   const hull=this.hull=new Body({mass:134,position:v(7.414,.012,3.52),material:mat.wood,
     collisionFilterGroup:HULL,collisionFilterMask:PROP,linearDamping:.091,angularDamping:.321,allowSleep:false})
   hull.addShape(new Box(v(1.067,.136,.305)))
   hull.addShape(new Box(v(.632,.28,.307)),v(.059,.406,0))
   hull.quaternion.setFromEuler(0,-.226,0)
   world.addBody(hull)
   this.voyage=0;this.rowing=false
   this.lastWake=-9;this.lastEvent=-9
 }
 fixed(shape,p,material=this.mats.shore){
   const b=new Body({mass:0,shape,position:p,material,collisionFilterGroup:GROUND,collisionFilterMask:PROP})
   this.world.addBody(b);return b
 }
 foundations(){
   const box=(x,y,z,w,h,d,yaw=0,roll=0,material)=>{
     const b=this.fixed(new Box(v(w/2,h/2,d/2)),v(x,y,z),material)
     b.quaternion.setFromEuler(0,-yaw,roll,'YXZ')
     return b
   }
   const wood=this.mats.wood
   for(let i=0;i<14;i++){
     const t=(i+.5)/14,x=lerp(spanA,spanB,t)
     let k=(archTop(t+.5/14)-archTop(t-.5/14))*14/(spanB-spanA),angle=Math.atan(k)
     box(x,archTop(t)-.108,bridgeZ,.257,.22,1.11,0,angle)
     for(let s of [-1,1])box(x,archTop(t)+.254,bridgeZ+s*.472,.257,.216,.075,0,angle)
   }
   for(let j=1;j<walkway.length;j++){
     let [a,b]=walkway[j-1],[c,d]=walkway[j]
     box((a+c)/2,.504,(b+d)/2,Math.hypot(c-a,d-b),.146,.794,Math.atan2(d-b,c-a),0,wood)
   }
   for(let s of [-1,1])box(gate.x+s*1.284,gate.y+.754,gate.z,1.29,1.52,.25)
   box(gate.x,gate.y+.1- .173,gate.z-.073,3.808,.149,1.174)
   box(gate.x,gate.y+1.39,gate.z,1.301,.193,.25)
   box(tea.x,tea.y-.085,tea.z+.251,3.867,.16,3.685,0,0,wood)
   box(tea.x,tea.y+.693,tea.z,2.982,1.394,2.014,0,0,wood)
   for(let s of [-1,1])box(tea.x,tea.y+1.813,tea.z+s*.757,3.782,.181,1.745,pi/2,-s*.496,wood)
   box(10.582,.31,1.891,1.233,.177,.774,0,0,wood)
   box(tower.x,tower.y-.13,tower.z,1.876,.26,1.876)
   box(tower.x,tower.y+2.351,tower.z,1.607,2.597,1.607,0,0,wood)
   box(pavilion.x,1.903,pavilion.z,1.786,.195,1.776)
   for(let [x,y,z,sides,r,h] of [[tower.x,tower.y,tower.z,8,.792,1.225],[pavilion.x,2,pavilion.z,6,.797,1.232]]){
     for(let j=0;j<sides;j++){
       let a=pi*2*j/sides+(sides===6?.074:pi/8)
       box(x+r*cos(a),y+h*.5,z+r*sin(a),.104,h,.104,0,0,wood)
     }
   }
   box(.235,3.35,-1.13,2.11,.264,2.1,0,0,wood)
   box(-1.18,2.282,-1.315,.416,1.612,.406,0,.061,wood)
   box(4.243,1.065,1.21,.134,1.448,.14,0,.035,wood)
 }
 blockGate(closed){
   if(closed&&!this.gateBlock)this.gateBlock=this.fixed(new Box(v(.617,.615,.031)),v(gate.x,gate.y+.659,gate.z),this.mats.wood)
   else if(!closed&&this.gateBlock){
      this.world.removeBody(this.gateBlock);this.gateBlock=null
   }
 }
 advanceMill(){
    const target=this.flow&&!this.cold?1:0
    this.flowAmount=clamp(this.flowAmount+dt*(target?1.612:-2.371))
    // A downward jet at the left rim creates positive axle torque.
    if(target&&this.time-this.pour>.89){this.pour=this.time;this.onEvent('mill',null,1)}
    const speed=this.mill.angularVelocity.z
    const force=this.flowAmount*23.69*clamp(1-speed*.362,.03,1.58)
    this.mill.applyForce(v(0,-force,0),v(-.651,.34,0))
    this.mill.torque.z-=speed*(this.cold?51.:2.87+3.429*Math.abs(speed))
 }
 iceAt(x,z){return this.frost.solid(x,z)}
 freeze(value){
   const w=Number(value),f=this.frost
   f.update(w,this.time)
   const anyIce=w>.006
   if(this.planeActive!==anyIce){
     this.planeActive=anyIce
     if(anyIce)this.world.addBody(this.ice)
     else this.world.removeBody(this.ice)
   }
   // The mill and mooring close during freeze-up. A stone is supported
   // according to the ice at its own position, independent of the boat.
   const h=this.hull
   const flag=this.iceAt(h.position.x,h.position.z)
   if(this.cold!==flag){
      this.cold=flag
      h.type=flag?Body.KINEMATIC:Body.DYNAMIC
      h.velocity.setZero();h.angularVelocity.setZero()
      h.updateMassProperties();h.wakeUp()
      if(flag)this.rowing=false
   }
   for(let i=this.items.length-1;i>=0;i--){
     const item=this.items[i],b=item.body
     const solid=this.iceAt(b.position.x,b.position.z)
     if(item.frozen===solid)continue
     item.frozen=solid
     b.wakeUp()
     if(solid){
       if(b.position.y< -item.r){this.remove(item);continue}
       b.collisionFilterMask|=ICE
       if(b.position.y<item.r&&this.ground(b.position.x,b.position.z)<0){
         b.position.y=item.r;b.velocity.y=Math.max(0,b.velocity.y)
       }
       item.wet=false
     }else{
       b.collisionFilterMask&=~ICE
       item.mark=null
       if(item.type==='snow'||item.type==='man'){
          item.life=Math.min(item.life,this.time-item.born+1.3)
          if(this.drag?.item===item)this.release()
       }
     }
   }
 }
 ringBell(strength=1){
   const b=this.bell
   const dir=Math.sign(b.velocity.x)||this.bellSide
   b.wakeUp()
   b.applyImpulse(v(dir*clamp((2.-Math.abs(b.velocity.x))*13.75*strength,0,27.9),0,0),v(0,-.202,0))
   this.bellTime=this.time
   this.bellSide*=-1
   this.onEvent('bell',null,1)
 }
 get time(){return this.tick*dt}
 get bellAngle(){return 2*Math.atan2(this.bell.quaternion.z,this.bell.quaternion.w)}
 toggleBoat(){
   if(!this.cold)this.rowing=!this.rowing
   return this.rowing
 }
 moveBoat(t){
   const b=this.hull
   if(this.cold)return
   if(this.rowing){
     this.voyage+=dt
     if(this.voyage>25.2){this.voyage=0;this.rowing=false}
   }
   const u=this.voyage*(2*pi/25.2)
   // Motion is driven by forces at the hull. A weak mooring spring holds its
   // berth when idle. Four displaced-water samples provide lift and roll.
   const goalX=7.414*cos(u),goalZ=3.52+3.046*(1-cos(u))*.5+1.78*sin(u)**2+.934*sin(u)
   const velX=this.rowing?-7.414*sin(u)*.2493:0,velZ=this.rowing?(1.523*sin(u)+3.56*sin(u)*cos(u)+.934*cos(u))*.2493:0
   let steer=Math.atan2(-.308*sin(u)+.225*cos(u),1)
   const fwd=b.quaternion.vmult(v(1,0,0))
   const angle=Math.atan2(fwd.z,fwd.x)
   const drift=.04*sin(t*.88)+.027*cos(t*.407)
   let effortX=(goalX-b.position.x)*2.58+(velX-b.velocity.x)*2.531
   let effortZ=(goalZ+drift-b.position.z)*2.58+(velZ-b.velocity.z)*2.531
   b.applyForce(v(effortX*b.mass,0,effortZ*b.mass))
   b.torque.y+=b.mass*(1.99*sin(angle-steer)-1.935*b.angularVelocity.y+.028*sin(t*1.42))
   for(let x of [-.819,.819])for(let z of [-.261,.261]){
     let arm=b.quaternion.vmult(v(x,-.117,z)),at=b.position.vadd(arm)
     const vy=b.getVelocityAtWorldPoint(at,v()).y
     const wave=.012*sin(at.x*1.78+2.17*t)+.008*sin(at.z*3.42-t*1.82)
     const displaced=clamp((wave-at.y)*.32,0,.081)
     let buoy=1000*gravity*displaced-411*vy
     b.applyForce(v(0,clamp(buoy,0,1420),0),arm)
   }
   if(this.rowing&&t-this.lastWake>.476){this.onEvent('wake',null,b.velocity.x);this.lastWake=t}
 }
 spawn(type,pos,vel=V(),r=.135){
   if(this.items.length>=42)this.remove(this.items.find(x=>x!==this.drag?.item))
   const density={snow:393,pebble:2578,fruit:858,light:384,man:187}[type]
   if(!density)throw Error('Unknown material '+type)
   const volume=4*pi*r**3/3
   const body=new Body({
     shape:new Sphere(r),material:this.mats[type],mass:density*volume,
     position:cp(pos),velocity:cp(vel),linearDamping:.047,angularDamping:.127,
     collisionFilterGroup:PROP,collisionFilterMask:GROUND|PROP|ICE|BELL|HULL|MILL,
     sleepTimeLimit:.514,sleepSpeedLimit:.089
   })
   if(type==='man'){
     body.addShape(new Sphere(.242),v(0,.434,0))
     body.addShape(new Box(v(.196,.041,.193)),v(0,-.282,0))
     body.angularDamping=.667
   }
   if(type==='light')body.angularFactor.set(0,1,0)
   body.angularVelocity.set(type==='light'?0:vel.z*2.051,.624,type==='light'?0:-vel.x*2.051)
   const item={type,body,r,volume,wet:false,frozen:undefined,skips:0,born:this.time,life:{snow:23,pebble:14,fruit:24,light:55,man:98}[type],struck:-10}
   if(!this.iceAt(pos.x,pos.z))body.collisionFilterMask&=~ICE
   body.addEventListener('collide',e=>{
      let speed=Math.abs(e.contact.getImpactVelocityAlongNormal())
      if(speed<.71||this.time-item.struck<.155)return
      item.struck=this.time
      this.onEvent(e.body===this.ice?'ice':e.body===this.bell?'gong':e.body.collisionFilterGroup===PROP?'bump':'land',item,speed)
   })
   this.world.addBody(body);this.items.push(item);this.onSpawn(item)
   return item
 }
 trajectory(target,eye,speed=1,dir=null,start=null,skip=false){
   const snow=this.iceAt(target.x,target.z)
   const type=snow?'snow':'pebble',r=snow?.162:.094
   skip=skip&&!snow
   let dx=dir?.x??(-eye.x-.452*eye.z),dz=dir?.z??(-eye.z+.452*eye.x)
   const m=Math.hypot(dx,dz)||1, travel=clamp(speed,.58,1.42)
   const range=(skip?3.1:2.36)*travel
   const origin=start||target.clone().addScaledVector(V(dx/m,0,dz/m),-range)
   if(!start)origin.y=Math.max(target.y,0)+(skip?.46:.614)
   const model=castArc(origin,target,r,Math.sqrt(travel),skip)
   return {...model,r,type}
 }
 cast(arc){
   const item=this.spawn(arc.type,arc.start,arc.velocity,arc.r)
   item.skips=arc.skip?3:0
   item.cast=arc
   item.body.angularVelocity.set(arc.velocity.z*2.58,arc.skip?29:3.72,-arc.velocity.x*2.58)
   return item
 }
 throwAt(target,eye,speed=1,dir=null,skip=false){
   return this.cast(this.trajectory(target,eye,speed,dir,null,skip))
 }
 grab(item,anchor){
   this.release()
   item.cast=null;item.skips=0
   item.body.wakeUp()
   const hand=new Body({mass:0,type:Body.KINEMATIC,collisionFilterGroup:0,collisionFilterMask:0,position:cp(anchor)})
   this.world.addBody(hand)
   const joint=new PointToPointConstraint(item.body,v(),hand,v(),item.body.mass*63)
   this.world.addConstraint(joint)
   this.drag={item,hand,joint,goal:cp(anchor)}
 }
 moveHand(pos){
   if(this.drag)this.drag.goal.copy(pos)
 }
 release(velocity){
   if(!this.drag)return
   const {item,hand,joint}=this.drag
   this.world.removeConstraint(joint);this.world.removeBody(hand);this.drag=null
   if(velocity){
     item.body.velocity.copy(velocity)
     item.body.angularVelocity.set(velocity.z*1.31,.374,-velocity.x*1.31)
   }
   item.born=this.time
   item.body.wakeUp()
 }
 remove(a){
   if(!a||!this.items.includes(a))return
   if(this.drag?.item===a)this.release()
   this.world.removeBody(a.body)
   this.items.splice(this.items.indexOf(a),1)
   this.onRemove(a)
 }
 clear(){
   for(let item of [...this.items])this.remove(item)
 }
 beforeStep(a,t){
   const {body:b,r}=a,p=b.position,vel=b.velocity
   if(this.drag?.item===a){
     const {hand,goal}=this.drag
     goal.vsub(hand.position,hand.velocity)
     hand.velocity.scale(Math.min(26,7.86/Math.max(.001,hand.velocity.length())),hand.velocity)
     b.wakeUp()
   }
   if(b.sleepState===Body.SLEEPING)return
   if(this.wind>0){
     const push=(.531+.473*sin(t*1.976+p.z*.62))*this.wind
     b.force.x+=b.mass*push*(a.type==='light'?2.004:a.type==='man'?.091:.557)
     b.force.z+=b.mass*push*.253*sin(t*.814)
   }
   const sub=clamp((r-p.y)/(2*r))
   if(!a.frozen&&sub>0){
     if(a.skips>0&&vel.y<-.4&&Math.hypot(vel.x,vel.z)>2.25&&this.ground(p.x,p.z)<-.05){
       this.onEvent('skip',a,Math.abs(vel.y))
       a.skips--;a.wet=false
       p.y=r+.002
       vel.x*=.794;vel.z*=.794;vel.y=Math.max(.58,Math.abs(vel.y)*.663)
       b.angularVelocity.y*=.812
       return
     }
     if(!a.wet&&vel.y<-.352&&this.ground(p.x,p.z)<.016)this.onEvent('splash',a,-vel.y)
     a.wet=true
     // Volume of a submerged spherical cap, including the mass of displaced water.
     const volume=a.volume*sub*sub*(3-2*sub)
     const flow=sin(.67*t+1.32*p.z)
     const force=1000*gravity*volume
     const drag=clamp(6.59*sub,.0,5.56)
     b.force.y+=force-b.mass*vel.y*drag
     b.force.x+=b.mass*(.139*flow+.063-vel.x)*drag
     b.force.z+=b.mass*(.104*cos(t*.744+p.x)+.057-vel.z)*drag
     b.angularDamping=.967
   }else{
     if(sub<.002)a.wet=false
     const onIce=a.frozen&&p.y<r+.015&&this.ground(p.x,p.z)<.036
     if(onIce&&a.type==='snow'&&Math.hypot(vel.x,vel.z)>.25){
       if(!a.mark)a.mark=p.clone()
       if(a.mark.distanceTo(p)>.047){
         this.onEvent('slide',a,vel.length());a.mark.copy(p)
       }
     }else a.mark=null
     const bank=p.y<this.ground(p.x,p.z)+r+.04
     b.linearDamping=onIce?.34:bank?.748:.047
     b.angularDamping=a.type==='man'?.698:onIce?.488:bank?.941:.127
   }
 }
 advance(time,coldAt){
   const end=Math.max(0,Math.floor(time*Hz+1e-6))
   if(this.tick===end)this.freeze(coldAt(time))
   while(this.tick<end){
     let t=this.time
     this.freeze(coldAt(t))
     this.onStep(t)
     this.moveBoat(t)
     this.advanceMill()
     for(let i=this.items.length-1;i>=0;i--){
       const a=this.items[i],p=a.body.position
       if(p.y< -1.181||Math.abs(p.x)>34||Math.abs(p.z)>34||t-a.born>a.life&&a!==this.drag?.item){this.remove(a);continue}
       this.beforeStep(a,t)
     }
     this.world.step(dt)
     this.tick++
   }
 }
}
