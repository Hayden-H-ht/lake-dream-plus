import {T,V,pi,clamp,sin,cos,randomMap,makeUniforms} from './math.js'
import {Actions} from './actions.js'
import {flowerMotion} from './blooms.js'
import {millCourt} from './mill.js'
import {architecture} from './architecture.js'
import {rootOf} from './geo.js'
import {atmosphere} from './air.js'
import {cranes,fishSchool} from './animals.js'
import {oldTree,shrubs,meadow,waterGarden,understory,foreground} from './garden.js'
import {buildPavilion} from './pavilion.js'
import {landscape,scholarStone} from './land.js'
import common from './common.glsl'
import vertex from './surface.vert.glsl'
import cut from './cut.glsl'
import lighting from './shade.glsl'
import material from './surface.frag.glsl'
import waterCode from './lake.glsl'
import frozen from './ice.glsl'
import grade from './post.glsl'

function target(w=1,h=1,compare=false,withDepth=true){
 const rt=new T.WebGLRenderTarget(w,h,{depthBuffer:withDepth,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 if(withDepth){
   const d=new T.DepthTexture(w,h,T.UnsignedIntType)
   if(compare){d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter}
   rt.depthTexture=d
 }
 return rt
}
const quadVertex='varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}'
const lakeVertex='varying vec3 vWorld; void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}'
export const home={yaw:0,angle:.412,zoom:1,level:1.41,x:0,z:0}
export class Lake {
 constructor(canvas,quality=1){
  // A null canvas runs the geometry, seasons, ray tests and physics in Node.
  if(canvas){
    const r=this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
    r.setClearColor(0x000000,0)
    r.autoClear=false
    r.info.autoReset=false
  }
  this.quality=quality
  this.main=new T.Scene()
  this.water=new T.Scene()
  this.submerged=new T.Scene()
  this.fx=new T.Scene()
  this.over=new T.Scene()
  this.close=new T.Scene()
  this.nearRT=target()
  this.camera=new T.OrthographicCamera(-1,1,1,-1,.2,80)
  this.refCam=this.camera.clone()
  this.lightCam=new T.OrthographicCamera(-12.28,12.28,11.39,-11.39,.3,46)
  let shadow=quality>1?4096:quality===1?3072:2048
  this.depth=target(shadow,shadow,true)
  this.mirror=target()
  this.colors=target()
  this.fish=target()
  this.noise=randomMap()
  this.rings=Array.from({length:10},()=>new T.Vector4(0,0,-100,0))
  this.ri=0
  const U=this.u=makeUniforms({
    time:0,gust:0,fair:0,rain:0,dusk:0,towerLight:0,teaLight:0,boatLamp:V(0,-50,0),wind:1,shake:0,lantern:0,jewel:0,closeLayer:0,accent:V(),mirror:0,spring:1,summer:0,autumn:0,winter:0,
    noiseMap:this.noise,eye:V(),sun:V(.634,1,-.624).normalize(),sunMatrix:new T.Matrix4(),
    touch:new T.Vector4(0,0,0,0),glow:V(),
    resolution:new T.Vector2(),shadowStep:1/shadow,shadowMapLake:this.depth.depthTexture,
    lakeSize:new T.Vector2(),reflection:this.mirror.texture,fishMap:this.fish.texture,rings:this.rings,
    yaw:0,elevation:0,span:10.8,flap:0,swimPhase:0,resting:0,finBeat:0,thrust:1,
    frame:this.colors.texture,zbuf:this.colors.depthTexture,scalePx:1,nearMap:this.nearRT.texture,nearAlpha:1,depthRange:79.8,depthBias:0
  })
  const mat=(vs,fs,opts={})=>new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:vs,fragmentShader:common+'\n'+fs,...opts})
  const vs=common+'\n'+vertex
  this.solid=mat(vs,cut+lighting+material)
  this.shadow=mat(vs,cut+'void main(){if(shed(int(vInfo.x+.5),vInfo.yz)||vP.y<-.01)discard;gl_FragColor=vec4(1.);}',{colorWrite:false})
  this.liquid=mat(lakeVertex,lighting+waterCode.replace('// INCLUDE ICE',frozen))
  const plane=this.plane=new T.Mesh(new T.PlaneGeometry(2200,2200),this.liquid)
  plane.rotateX(-pi/2)
  plane.name='烟波'
  this.water.add(plane)
  this.result=new T.Mesh(new T.PlaneGeometry(2,2),mat(quadVertex,grade,{depthTest:false,depthWrite:false}))
  this.result.frustumCulled=false
  this.resultScene=new T.Scene()
  this.resultScene.add(this.result)
  const add=rootOf(this.main,this.solid)
  landscape(add)
  scholarStone(add)
  this.pavilion=buildPavilion(add)
  oldTree(add)
  this.treeTips=[];shrubs(add,this.treeTips);this.meadow=meadow(add,quality<1)
  understory(add)
  this.blooms=waterGarden(add)
  this.dynamic=[]
  this.buildings=architecture(add)
  this.court=millCourt(add)
  this.actions=new Actions(this,add)
  this.flowersFX=flowerMotion(this,add)
  this.dynamic.push((t,cam,w)=>this.flowersFX.sync(t,w))
  cranes(this);fishSchool(this);foreground(this);atmosphere(this)
  this.lastShadow=-100
  this.prevWinter=-1
  this.size(1280,720)
 }
 size(width,height){
  let w=Math.floor(width),h=Math.floor(height)
  const u=this.u,g=this.quality
  this.renderer?.setSize(w,h,false)
  this.colors.setSize(w,h)
  this.nearRT.setSize(Math.round(w*.322),Math.round(h*.322))
  const factor=g>1?.87:g===1?.706:.5
  this.mirror.setSize(Math.round(w*factor),Math.round(h*factor))
  this.fish.setSize(Math.round(w*.805),Math.round(h*.805))
  u.resolution.value.set(w,h)
  u.lakeSize.value.set(w,h)
  u.scalePx.value=h/1080
  this.width=w;this.height=h
  this.ratio=w/h
 }
 ring(x,z,t,scale=1){
   this.rings[this.ri].set(x,z,t,scale)
   this.ri=(this.ri+1)%this.rings.length
 }
 view(cam){
   let {yaw,angle,zoom,level,x,z}=cam
   const span=this.u.span.value=Math.max(15.05,26.22/this.ratio)/zoom
   const cf=this.camera,mr=this.refCam
   // Keep the entire water rectangle between both clip planes, including
   // very tall phones viewed from a low elevation while fully zoomed out.
   const distance=Math.max(30,(span*.5+Math.abs(level)+2)/Math.tan(angle)+6)
   this.u.depthRange.value=distance*2+19.8
   this.u.depthBias.value=30-distance
   let dir=this.u.eye.value.set(sin(yaw)*cos(angle),sin(angle),cos(yaw)*cos(angle))
   let look=V(x,level,z)
   for(let camera of [cf,mr]){
     camera.left=-span*this.ratio/2;camera.right=-camera.left
     camera.top=span/2;camera.bottom=-span/2
     camera.far=distance*2+20
     camera.position.copy(look).addScaledVector(dir,distance)
     if(camera===mr){camera.position.y*=-1;look.y*=-1}
     camera.lookAt(look)
     camera.updateProjectionMatrix()
     camera.updateMatrixWorld(true)
   }
   this.u.yaw.value=yaw
   this.u.elevation.value=angle
 }
 paint(t,cam=home,colors=[1,0,0,0],precise=false){
   const r=this.renderer,u=this.u
   this.view(cam)
   u.time.value=t
   ;[u.spring.value,u.summer.value,u.autumn.value,u.winter.value]=colors
   for(let fn of this.dynamic)fn(t,cam,colors)
   if(!r){this.main.updateMatrixWorld(true);return}
   r.info.reset()
   const sun=this.lightCam
   if(precise || Math.abs(this.lastShadow-t)>.16||Math.abs(u.winter.value-this.prevWinter)>.012){
     sun.position.copy(u.sun.value).multiplyScalar(22).addScaledVector(V(0,1,0),1.42)
     sun.lookAt(0,1.42,0);sun.updateMatrixWorld()
     u.sunMatrix.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
     r.setRenderTarget(this.depth)
     r.clear()
     this.main.overrideMaterial=this.shadow
     r.render(this.main,sun)
     this.main.overrideMaterial=null
     this.lastShadow=t
     this.prevWinter=u.winter.value
   }
   r.setRenderTarget(this.mirror);r.clear()
   u.mirror.value=1
   r.render(this.main,this.refCam)
   u.mirror.value=0
   r.setRenderTarget(this.fish);r.clear()
   r.render(this.submerged,this.camera)
   r.setRenderTarget(this.colors);r.clear()
   r.render(this.main,this.camera)
   r.render(this.water,this.camera)
   r.render(this.fx,this.camera)
   if(u.nearAlpha.value>.001){r.setRenderTarget(this.nearRT);r.clear();u.closeLayer.value=1;r.render(this.close,this.camera);u.closeLayer.value=0}
   r.setRenderTarget(null);r.clear()
   r.render(this.resultScene,this.camera)
   if(this.over.children.length)r.render(this.over,this.camera)
 }
}
