import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {compile} from './build.mjs'

const html=await compile()
assert(!/<(script|video|img|audio|iframe)[^>]+\bsrc\s*=/i.test(html))
assert(!html.includes('<!--SCRIPT-->'))
assert(html.includes('云汀四时')&&html.includes('山水新境'))
assert(html.includes('cannon.js Authors')&&html.includes('three.js authors'))
const modules=await build({stdin:{contents:`
 export { Director,spots } from './src/director.js'
 export { Lake,home } from './src/engine.js'
 export { Soundscape,compose } from './src/sound.js'
 export { T,V } from './src/math.js'
 export { duration,palette,viewAt,season } from './src/timeline.js'
 export { pickObject,pointerRay } from './src/picking.js'
 export { GardenWorld,Hz } from './src/physics.js'
`,resolveDir:process.cwd()},loader:{'.glsl':'text'},platform:'browser',format:'esm',bundle:true,write:false})
const {Lake,home,Director,spots,T,V,duration,palette,season,viewAt,pickObject,pointerRay,GardenWorld,Hz,compose,Soundscape}=
 await import('data:text/javascript;base64,'+Buffer.from(modules.outputFiles[0].contents).toString('base64'))
const approx=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<=tol,'expected '+a+' near '+b+' +/- '+tol)
assert.equal(duration,90)
const lake=new Lake(null,1), world=lake.world, game=lake.actions, director=new Director(lake,new Soundscape(),true)
const pose=(t=0,k=0,c=home)=>lake.paint(t,c,season(k))
const frame=dt=>{director.update(dt);lake.paint(director.t,director.camera,director.weights)}
const run=(seconds,rate=30)=>{for(let i=0;i<Math.round(seconds*rate);i++)frame(1/rate)}
const pick3D=p=>{
  const pos=p.clone().project(lake.camera)
  assert(Math.max(Math.abs(pos.x),Math.abs(pos.y))<1,'outside frame '+p.toArray())
  return pickObject(lake,.5+.5*pos.x,.5-.5*pos.y)
}
let tris=0
let geos=new Set()
for(let scene of [lake.main,lake.submerged,lake.close]){
 scene.traverse(m=>{
   if(!m.isMesh||geos.has(m.geometry))return
   let g=m.geometry
   geos.add(g)
   assert(g.attributes.position.data.array.every(Number.isFinite),m.name+' invalid vertex')
   assert(g.index.array.every(i=>i<g.attributes.position.count),m.name+' invalid triangle')
   tris+=g.index.count/3
 })
}
console.log('Geometry:',tris,'unique triangles,',game.fruits.length,'persimmons,',lake.flowers.length,'additional summer flowers,',lake.insects.length,'insects')
assert(tris>950000)
assert(game.fruits.length>15&&lake.flowers.length>200&&lake.insects.length>=30)
let old=null
for(let j=0;j<duration*30;j++){
 const cam=viewAt(j/30),c=palette(j/30)
 assert(c.every(f=>f>=0&&f<=1))
 approx(c.reduce((x,y)=>x+y,0),1)
 assert(Object.values(cam).every(Number.isFinite))
 if(old)for(let k in cam)assert(Math.abs(cam[k]-old[k])<.176,k+' jump at '+j)
 old=cam
}
for(let [t,k] of [[0,0],[37,1],[60,2],[79,3],[89,0]])assert.equal(palette(t)[k],1)
for(const [w,h] of [[1920,1080],[390,844],[320,926],[1248,527],[768,1024],[1200,780]]){
 lake.size(w,h)
 for(const angle of [.136,.412,1.342])for(const zoom of [.714,1,7.88]){
   lake.view({...home,angle,zoom})
   for(let x of [0,1])for(let y of [0,1]){
     let p=pointerRay(lake,x,y).ray.intersectPlane(new T.Plane(V(0,1,0),0),V())
     assert(p&&Math.abs(p.clone().project(lake.camera).z)<1,'Water outside viewport')
   }
 }
}
console.log('Camera:',duration*30,'poses & 54 viewport tests')
lake.size(1280,720)
pose()
for(let [xyz,names] of [
 [[.235,3.74,-1.13],['听雨亭']],
 [[-9.54,3.51,-.94],['栖霞塔','飞檐']],
 [[-6.84,1.121,-.43],['拾月桥','桥栏']],
 [[9.48,1.49,.24],['槅扇','临水茶舍','茶灯']],
 [[7.41,.346,3.52],['乌篷船']],
 [[2.312,0,9.41],['水','锦鲤']],
 [[-.966,2.427,-1.334],['虬枝','松枝','松冠','春花']],
 [[-5.136,1.954,.315],['玲珑石']]
]){
 let picked=pick3D(V(...xyz))
 assert(names.includes(picked.kind),'Expected '+names+' hit '+picked.kind)
}
const shown=arr=>arr.filter(q=>q.visible).length
pose(0,1,spots.flowers)
assert.equal(shown(lake.insects.map(a=>a.mesh)),lake.insects.length)
assert.equal(shown(lake.cranes),3)
assert(lake.main.getObjectByName('夏花').visible)
pose(0,2,spots.orchard)
let ripe=game.fruits.map(f=>pick3D(f.mesh.position)).filter(h=>h.kind==='丹柿')
assert(ripe.length>6,'fruit occluded')
assert.equal(shown(lake.insects.map(a=>a.mesh)),0)
console.log('Picking: 8 landmarks,',ripe.length,'visible fruit hits')
const a=ripe[0];director.change(2);run(.35)
director.tap(a.kind,a.p,a.object)
assert.equal(world.items.length,1)
run(.51)
assert(world.items[0].body.position.y<a.p.y)
director.seasonal();run(.41)
assert(world.items.length>=6)
director.change(3);run(.5)
assert.equal(world.cold,true)
assert.equal(shown(lake.cranes),0)
assert.equal(shown(lake.swimmers.map(q=>q.fish)),0)
assert.equal(shown(lake.insects.map(q=>q.mesh)),0)
assert.equal(shown(game.fruits.map(a=>a.mesh)),0)
assert(!lake.main.getObjectByName('夏花').visible)
assert(!lake.main.getObjectByName('春花').visible)
assert.equal(world.items.length,0)
assert.equal(pick3D(V(-2,0,5.526)).kind,'冰')
let winterPos=world.hull.position.clone()
director.tap('丹顶鹤',V())
director.tap('乌篷船',V())
assert(!world.rowing)
director.seasonal();run(1.31)
assert.equal(world.items[0].type,'snow')
assert(game.hits.some(q=>q.z>0),'no ice impact')
assert.equal(shown(lake.cranes),0)
approx(winterPos.distanceTo(world.hull.position),0)
const ball=world.items[0],xStart=ball.body.position.x
run(.61)
assert(ball.body.position.x>xStart+.1)
assert(ball.body.position.y>.134)
world.grab(ball,ball.body.position)
world.moveHand(V(1.42,2.26,6.606))
run(.98);assert(ball.body.position.y>2)
world.release(V(1.65,1.86,.221));run(.8)
assert(ball.body.position.x>2&&ball.body.position.y<.6)
director.change(0);run(2)
assert(!world.cold&&!world.items.some(a=>a.type==='snow'))
assert.equal(shown(lake.cranes),3)
assert.equal(shown(lake.swimmers.map(q=>q.fish)),10)
director.light(V(0,0,7.67));run(1.856)
const lamp=world.items[0]
assert(lamp.body.position.y>-.019&&lamp.body.position.y<.144)
director.night();director.tap('临水茶舍',V(9.47,1.237,-.41));run(2.66)
assert(game.open&&game.door>.99&&lake.u.dusk.value===1)
assert(lake.buildings.doors[0].position.x<-.402)
director.tap('临水茶舍',V(9.47,1.237,-.41));run(1.122)
assert.equal(game.door,0)
director.tap('栖霞塔',V(-9.54,2,-.94))
run(.251)
assert(Math.abs(world.bellAngle)>.183)
director.tap('乌篷船',V(7,.543,3))
run(5)
assert(world.hull.position.x<3&&Math.abs(world.hull.position.y)<.05)
director.tap('乌篷船',V(2,.543,6))
assert(!world.rowing)
for(let name in spots){director.visit(name);run(.21);assert.equal(director.focus,name)}
director.reset();run(.52)
director.paused=true
let then=world.tick;run(3)
assert.equal(then,world.tick)
director.paused=false
director.zoom(100);assert.equal(director.camera.zoom,7.88)
director.zoom(.0001);assert.equal(director.camera.zoom,.714)
console.log('Interactions: pick, shake, freeze, sliding, grab and fling, float, thaw, lamp, door, night, bell, boat, pause')
director.weather();run(2)
assert(lake.u.rain.value>.53)
director.weather();run(2)
assert(lake.u.rain.value<.024&&lake.u.fair.value>.97)
director.weather()
director.visit('gate');run(.39)
let gate=pick3D(V(3.674,1.089,-3.483))
assert.equal(gate.kind,'月扉')
director.tap(gate.kind,gate.p,gate.object);run(1.42)
assert(game.gate>.98&&!world.gateBlock)
director.tap('花墙',V(3.07,1.4,-3.441));run(1.56)
assert(game.gate===0&&world.gateBlock)
director.visit('mill');run(1.2)
const mill=pick3D(V(-.243,.854,-4.247))
assert(['水车','竹引泉'].includes(mill.kind))
const prev=world.mill.angularVelocity.z
assert(prev>.32)
director.tap('水车',mill.p);run(4.21)
assert(world.mill.angularVelocity.z<prev*.148&&!world.flow)
director.tap('水车',mill.p);run(3.876)
assert(world.mill.angularVelocity.z>.39&&world.flow)
director.change(3);director.visit('lake');run(2.26)
assert(world.cold&&world.flowAmount===0&&Math.abs(world.mill.angularVelocity.z)<.083)
const person=director.snowman(V(.243,0,5.669))
run(1.26)
approx(person.body.position.y,.324,.023)
assert.equal(pick3D(V(.243,.792,5.669)).kind,'雪人')
let x=person.body.position.x
world.spawn('snow',V(-.441,.17,5.677),V(5,0,0),.17)
let shift=0,spin=0,returning=false
for(let k=0;k<60;k++){
 frame(1/120)
 shift=Math.max(shift,person.body.position.x-x)
 spin=Math.max(spin,Math.abs(person.body.angularVelocity.z))
 if(shift>.02&&person.body.position.x<x+shift-.005)returning=true
}
assert(shift>.022&&spin>.31&&returning,'snowman response missing')
console.log('Deflection',(shift*100).toFixed(2),'cm and rebound',spin.toFixed(2),'rad/s')
director.change(0);director.change(2);director.change(1);run(2.5)
assert.equal(director.id,1)
assert.equal(world.cold,false)
assert(!world.items.some(q=>q.type==='man'||q.type==='snow'))
console.log('New features: weather, gate, wheel inertia, frozen waterwheel, snowman hit and rapid thaw')
const test=new GardenWorld(world.bank)
const counts={}
test.onEvent=(kind,item)=>counts[kind]=(counts[kind]||0)+1
const falling=test.spawn('pebble',V(0,3,7),V(),.1)
test.advance(.25,()=>false)
approx(falling.body.position.y,3-9.81*.25*.25*.5,.014)
test.advance(3,()=>false)
assert(counts.splash>0&&test.items.length===0)
const plinth=test.spawn('fruit',V(.235,2.7,-1.13),V(),.136)
test.advance(4.6,()=>false)
approx(plinth.body.position.y,2.136,.034)
test.clear();test.freeze(true)
const strike=test.spawn('snow',V(-1,.164,7.32),V(3,0,0),.163)
const still=test.spawn('snow',V(.056,.164,7.32),V(),.163)
test.advance(5.26,()=>true)
assert(counts.bump>=1&&still.body.position.x>.17&&strike.body.velocity.x<2)
for(let i=0;i<66;i++)test.spawn('snow',V((i%9)*.7,1+Math.floor(i/9)*.433,6.45),V(),.16)
assert.equal(test.items.length,42)
test.advance(7.86,()=>true)
assert(test.items.every(a=>Number.isFinite(a.body.position.x)&&a.body.position.y>=.087))
test.clear()
assert(!test.world.constraints.some(x=>x!==test.hinge&&x!==test.millJoint))
const film=(fps)=>{
 const samples=[]
 director.play()
 for(let i=0;i<duration*fps;i++){
    frame(1/fps)
    if((i+1)%fps===0){
      const seconds=(i+1)/fps
      if(seconds===61||seconds===64||seconds===77||seconds===79){
         assert(world.items.length)
         samples.push(world.items.map(({type,body})=>[type,...body.position.toArray().map(v=>+v.toFixed(4))]))
      }
      if(seconds===78){assert.equal(shown(lake.cranes),0);assert(world.cold)}
      if(seconds===89){assert(!world.cold);assert.equal(shown(lake.cranes),3)}
    }
 }
 run(2)
 assert(!director.touring&&director.id===0)
 approx(director.camera.zoom,1)
 return samples
}
assert.deepEqual(film(30),film(24))
console.log('Simulation: 120 Hz gravity, shore, sphere collision, 42-body cap and deterministic replay at 24/30 fps')
const waves=compose(16000,duration,true)
for(let channel of waves){
 assert.equal(channel.length,duration*16000)
 assert(channel.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
 assert(channel.some(v=>Math.abs(v)>.05))
}
console.log('PASS • offline HTML • stereo synthesis • WebGL source assembly')
