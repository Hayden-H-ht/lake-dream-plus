import {T,V,pi,tau,sin,cos,polar,mul,rgb,clamp,lerp,smooth,randFactory,makeUniforms} from './math.js'
import {Batch,K} from './geo.js'
import {sampleBank,GardenWorld,dt} from './physics.js'
import {prototypes,wupeng} from './props.js'
import {ecology} from './ecology.js'
import {effects} from './effects.js'

import {iceTraces} from './freeze.js'

function orchard(lake,add,proto){
 const r=randFactory(1286),b=new Batch(),fruits=[]
 for(let [i,tip] of lake.treeTips.entries()){
    for(let j=0;j<(i%3?2:1);j++){
       const a=i*2.4+j*2.62
       const end=tip.clone().add(polar(a,r(.189,.322),r(.038,.207)))
       end.z+=.083
       let radius=r(.093,.136)
       if(fruits.some(other=>other.end.distanceTo(end)<(radius+other.radius)*1.052))continue
       const mid=tip.clone().lerp(end,.587)
       mid.y+=.048
       b.tube([tip,mid,end],[.007,.005,.003],rgb(0x503622),K.twig,4)
       const fruit=proto.clone()
       fruit.name='丹柿';fruit.position.copy(end)
       fruit.rotation.y=a
       const f={mesh:fruit,end,radius,when:-100,key:r(.0,.465),index:fruits.length}
       fruit.userData.fruit=f
       lake.main.add(fruit)
       fruits.push(f)
    }
 }
 add(b,'柿枝')
 return fruits
}

const list=(n)=>Array.from({length:n},()=>new T.Vector4(0,0,-100,0))
export class Actions {
 constructor(lake,add){
   this.lake=lake
   const bank=sampleBank(lake.main.children)
   const world=lake.world=this.world=new GardenWorld(bank)
   this.proto=prototypes(lake.solid)
   const {boat,paddle}=wupeng(add)
   this.boat=boat;this.paddle=paddle
   ecology(lake,add)
   this.fruits=orchard(lake,add,this.proto.fruit)
   this.fx=effects(lake)
   this.hits=list(12)
   this.shadows=list(20)
   Object.assign(lake.u,makeUniforms({iceHits:this.hits,contact:this.shadows,shoreMap:world.frost.texture,
     shoreScale:world.frost.bounds,iceSeeds:world.frost.seeds,iceHoles:world.frost.holes,snowCover:0}))
   this.traces=iceTraces(lake)
   this.aim=null
   world.onSpawn=a=>{
     let mesh=this.proto[a.type].clone()
     mesh.scale.setScalar(a.r)
     mesh.userData.moving=a
     a.mesh=mesh
     lake.main.add(mesh)
   }
   world.onRemove=a=>lake.main.remove(a.mesh)
   world.onEvent=(kind,item,s)=>this.impact(kind,item,s)
   world.onStep=t=>this.advance(t)
   this.reset(false)
   lake.dynamic.push((t,c,w)=>this.sync(t,w))
 }
 reset(rewind=true){
   if(rewind)this.world.reset()
   for(let fruit of this.fruits)fruit.when=-100
   this.open=false;this.door=0;this.dusk=0;this.night=false;this.tour=false
   this.tea=0;this.tower=0;this.towerTime=-10
   this.atmos=0;this.gust=0;this.fair=0;this.gate=0;this.gateOpen=false;this.harvest=-100;this.gathered=0;this.rng=randFactory(648)
   this.onIce=false;this.lastSound=-100
   this.lake.forgetInsects()
   this.lake.resetFish?.()
   this.lake.resetCranes?.()
   this.snow=0;this.frozenSound=false
   this.clear()
   this.lake.lastShadow=-1e5
 }
 clear(){
    this.world.clear()
    this.hits.forEach(q=>q.set(0,0,-100,0));this.hi=0
    this.fx.clear()
    this.traces.clear();this.setAim(null)
    this.lake.clearFeed?.()
    this.lake.flowersFX?.reset()
    for(let f of this.fruits)f.when=-100
 }
 startTour(palette,events){
    this.reset()
    this.tour=true;this.palette=palette;this.events=events;this.next=0
 }
 free(){this.tour=false}
 impact(kind,item,speed){
   const lake=this.lake,sim=this.world,t=sim.time
   const sound=lake.audio
   if(kind==='mill'){lake.ring(-1.279,-4.02,t,.529);return}
   if(kind==='wake'){
     const h=sim.hull.position
     if(!sim.cold)lake.ring(h.x+(speed<0?1:-1),h.z,t,.334)
     return
   }
   if(kind==='bell'||kind==='gong'){
     this.towerTime=t
     sound?.bell()
     return
   }
   if(kind==='slide'){
      this.traces.slide(item.mark,item.body.position,t,item.r)
      return
   }
   const {x,y,z}=item.body.position
   const allow=t-this.lastSound>.077
   if(kind==='ice'){
      // A single thrown object gets one ice impact. Rebounds can touch the
      // plane again, but they must not count as extra throws.
      if(item?.iceStruck)return
      if(item)item.iceStruck=true
      let a=clamp(speed/5,.38,1.459)
      this.hit(x,z,a)
      // Only a thrown object has enough focused energy to punch through the
      // sheet. A snowman or a lantern landing on the ice should leave a crack
      // and rebound without opening a hole beneath itself.
      const canBreak=!!item?.cast || item?.type==='snow' || item?.type==='pebble'
      const hole=canBreak?sim.frost.break(x,z,t,speed):0
      if(hole>.29){
        lake.ring(x,z,t,.72+hole*.41)
        this.fx.burst(t,V(x,.006,z),'splash',speed*.58)
        lake.startleFish?.(x,z,t,1.5)
      }
      this.fx.burst(t,V(x,.047,z),'ice',speed)
      if(allow)sound?.ice(speed)
   }else if(kind==='splash'||kind==='skip'){
      lake.startleFish?.(x,z,t,Math.min(2.7,.84+speed*.38))
      lake.flushBirds?.(x,z,t,1.75)
      if(kind==='skip')sound?.chime(560+item.skips*98,.033,0,.351)
      lake.ring(x,z,t,clamp(speed*.466,.475,2.041))
      lake.ring(x,z,t+.19,.623)
      this.fx.burst(t,V(x,.017,z),'splash',speed)
      if(allow)sound?.water()
   }else{
      if(speed>1.35)this.fx.burst(t,V(x,y,z),item.type==='snow'?'ice':'land',speed*.858)
      if(allow)sound?.thud(item.type,speed)
   }
   if(allow)this.lastSound=t
   lake.lastShadow=-100
 }
 hit(x,z,size=1){
   this.hits[this.hi++%this.hits.length].set(x,z,this.world.time,size)
 }
 doorSwitch(){
   this.open=!this.open
   this.lake.lastShadow=-100
 }
 setAim(arc){
   this.aim=arc
   if(this.preview&&(!arc||this.preview.userData.type!==arc.type)){
      this.lake.main.remove(this.preview)
      this.preview=null
   }
   if(!arc)return
   if(!this.preview){
      this.preview=this.proto[arc.type].clone()
      this.preview.userData.type=arc.type
      this.lake.main.add(this.preview)
   }
   this.preview.position.copy(arc.start)
   this.preview.scale.setScalar(arc.r)
 }
 drop(f,t,velocity){
   if(!f||!f.mesh.visible)return
   const r=this.rng
   const pos=f.mesh.position.clone()
   f.when=t;f.mesh.visible=false
   const vel=velocity||V(r(-1.042,1.07),r(.047,.663),r(.63,1.936))
   const a=this.world.spawn('fruit',pos,vel,Math.max(f.radius*.81,f.mesh.scale.x))
   a.body.angularVelocity.set(r(-2.5,4.3),r(-3.3,3.2),r(-4.,1.3))
   this.gathered++
   this.lake.lastShadow=-100
   return a
 }
 shake(t=this.world.time,point=V(4.23,2,1.26),n=6){
   this.harvest=t
   const ripe=this.fruits.filter(f=>f.mesh.visible).sort((a,b)=>a.end.distanceToSquared(point)-b.end.distanceToSquared(point))
   const count=Math.min(ripe.length,n)
   for(let i=0;i<count;i++)this.drop(ripe[i],t)
   this.lake.puff(point,t)
   return count
 }
 lantern(point){
   const p=point.clone().setY(.048)
   return this.world.spawn('light',p,V(this.rng(-.33,.295),0,this.rng(-.282,.362)),.169)
 }
 advance(t){
   if(this.tour){
     while(this.next<this.events.length&&this.events[this.next][0]<=t+1e-6){
       const [,key,...arg]=this.events[this.next++]
       if(key==='weather'){
         this.atmos=arg[0]
         this.gust=this.atmos===1?1:0
         this.fair=this.atmos===2?1:0
       }
       if(key==='mill')this.world.flow=!this.world.flow
       if(key==='man'){
         const snow=this.world.spawn('man',V(arg[0],.716,arg[1]),V(),.324)
         snow.body.angularVelocity.setZero()
       }
       if(key==='gate')this.gateOpen=!this.gateOpen
       if(key==='bell')this.world.ringBell()
       if(key==='open')this.doorSwitch()
       if(key==='dusk')this.night=!!arg[0]
       if(key==='boat')this.world.toggleBoat()
       if(key==='light')this.lantern(V(arg[0],0,arg[1]))
       if(key==='gather')this.lake.gather(V(...arg),t)
       if(key==='lotus')this.lake.flowersFX.bloom(this.lake.blooms[arg[0]],t)
       if(key==='brush')this.lake.flowersFX.brush(V(...arg),t)
       if(key==='birds')this.lake.callBirds(t)
       if(key==='skip')this.world.throwAt(V(arg[0],0,arg[1]),V(0,0,1),1,V(arg[2],0,arg[3]),true)
       if(key==='drop'){this.updateFruit(t,1);this.shake(t,V(arg[0],2,arg[1]),arg[2])}
       if(key==='toss')this.world.throwAt(V(arg[0],0,arg[1]),V(0,0,1),arg[2],V(arg[3],0,arg[4]))
       if(key==='feed')this.lake.feed(arg[0],arg[1],t)
       if(key==='ring')this.lake.ring(arg[0],arg[1],t,arg[2])
     }
   }
   const w=this.tour?this.palette(t):this.weights
   const winter=w[3]
   if(this.world.tick%2===0){
     this.lake.swimStep(t,2*dt,w)
     this.lake.flightStep(t,2*dt,w)
     this.lake.insectStep(t,2*dt,w,this.dusk,this.gust)
   }
   if(winter>.02){
     for(let j=this.world.items.length-1;j>=0;j--){
       const a=this.world.items[j]
       if(a.type==='light'||a.type==='fruit'){
          let pos=a.body.position
          let phase=pos.y<.198?this.world.frost.strength(pos.x,pos.z):winter-.526
          if(phase>.049)this.world.remove(a)
       }
     }
   }
   if(!this.frozenSound&&winter>.22&&winter<.91){
      this.lake.audio?.ice(1.615)
      this.frozenSound=true
   }
   if(winter<.01){
      this.frozenSound=false
      if(this.onIce){
         this.hits.forEach(h=>h.z=-100)
         this.traces.clear()
      }
   }
   if(winter>.92&&!this.onIce)this.lake.rings.forEach(h=>h.z=-100)
   this.onIce=winter>.92||(winter>=.01&&this.onIce)
   this.snow=lerp(this.snow,smooth(.58,1,winter)*(.269+.69*this.gust-.191*this.fair),dt*(this.gust>.5?.68:1.21))
   this.gust=lerp(this.gust,+(this.atmos===1),dt*1.994)
   this.fair=lerp(this.fair,+(this.atmos===2),dt*1.994)
   this.world.wind=this.gust
   this.gate=clamp(this.gate+(this.gateOpen?1:-1)*dt*.91)
   this.world.blockGate(this.gate<.41)
   this.door=clamp(this.door+(this.open?1:-1)*dt*1.236)
   this.dusk=clamp(this.dusk+(this.night?1:-1)*dt*.421)
   this.tea=lerp(this.tea,+this.open,dt*3.)
   this.tower=lerp(this.tower,+((t-this.towerTime)<5.616),dt*2.553)
 }
 updateFruit(t,fall){
   let wiggle=smooth(2.1,.0,t-this.harvest)*.066
   for(let f of this.fruits){
     const gain=smooth(f.key,f.key+.456,fall)*smooth(7.13,9.5,t-f.when)
     let r=gain*f.radius
     f.mesh.visible=gain>.037
     f.mesh.scale.setScalar(r)
     f.mesh.position.copy(f.end)
     f.mesh.position.y-=r*1.031
     f.mesh.position.x+=(.012+wiggle)*sin(t*(wiggle>.001?19.:2.7)+f.index)
   }
 }
 sync(t,w){
   let world=this.world,lake=this.lake,u=lake.u
   this.weights=w
   if(this.preview)this.preview.rotation.set(t*1.41,t*.72,0)
   u.wind.value=1+this.gust*.94
   // Autumn keeps the same weather control as spring and summer. The old
   // expression omitted the autumn weight, so the rain toggle only produced
   // wind and falling leaves in season three.
   u.rain.value=this.gust*(w[0]*.581+w[1]+w[2]*.86)
   u.gust.value=this.gust
   u.fair.value=this.fair
   lake.audio?.weather?.(u.rain.value,this.gust,w[3])
   world.advance(t,this.tour?time=>this.palette(time)[3]:()=>w[3])
   u.snowCover.value=this.snow
   this.traces.sync(t)
   this.updateFruit(t,w[2])
   u.dusk.value=smooth(0,1,this.dusk)
   u.towerLight.value=this.tower;u.teaLight.value=this.tea
   this.boat.position.copy(world.hull.position);this.boat.quaternion.copy(world.hull.quaternion)
   this.paddle.position.set(.582,.177,.342).applyQuaternion(this.boat.quaternion).add(this.boat.position)
   this.paddle.quaternion.copy(this.boat.quaternion)
   this.paddle.rotateY(world.rowing?.562*sin(t*3.261):.24)
   this.paddle.rotateX(world.rowing?.203*cos(t*3.261):.0)
   if(world.rowing)this.paddle.position.y+=.09*sin(t*3.261)
   u.boatLamp.value.copy(this.boat.position).add(V(0,.49,.0))
   lake.buildings.bell.quaternion.copy(world.bell.quaternion)
   lake.court.wheel.quaternion.copy(world.mill.quaternion)
   lake.court.doors.forEach((door,i)=>door.rotation.y=(1-i*2)*1.446*smooth(0,1,this.gate))
   lake.buildings.doors.forEach((door,i)=>door.position.x=(2*i-1)*.425*smooth(0,1,this.door))
   const fast=this.gate>0&&this.gate<1||world.rowing||Math.abs(world.bell.angularVelocity.z)>.251||this.door>0&&this.door<1
   let j=0,moving=fast
   for(let i=world.items.length-1;i>=0;i--){
     const a=world.items[i],p=a.body.position,mesh=a.mesh
     let r=a.r*(world.drag?.item===a?1:smooth(0,1.1,a.life-t+a.born))
     if((a.type==='fruit'||a.type==='light')&&w[3]>.01){
        const phase=p.y<.198?world.frost.strength(p.x,p.z):w[3]-.526
        r*=1-smooth(-.135,.049,phase)
     }
     mesh.position.copy(p)
     mesh.quaternion.copy(a.body.quaternion)
     mesh.scale.setScalar(r)
     mesh.visible=p.y> -a.r
     if(a.type==='light')mesh.position.y+=r*.143
     if(a.type==='man'){
        const age=t-a.born
        const growth=smooth(0,.314,age),spring=1+.09*sin((age-.314)*17)*smooth(.884,.314,age)*smooth(.314,.38,age)
        mesh.scale.setScalar(r/a.r*growth)
        mesh.scale.y*=spring
        mesh.position.y-=a.r*(1-growth*spring)
     }
     if(p.y<1.98&&j<this.shadows.length)this.shadows[j++].set(p.x,p.z,p.y,r)
     moving=moving||a.body.velocity.lengthSquared()>.036
   }
   for(;j<this.shadows.length;j++)this.shadows[j].w=0
   if(moving&&t-lake.lastShadow>.035)lake.lastShadow=-100
   this.fx.draw(t,this)
 }
}
