import {T,V,polar,pi,sin,cos,clamp,smooth,randFactory,tau,rgb,lerp,makeUniforms} from './math.js'
import common from './common.glsl'
import particleVertex from './air.vert.glsl'
import particlePixel from './air.frag.glsl'

// Both the interactive view and the film use a deterministic time field.
// Each effect has its own start time so pause, replay and frame export agree.
export function atmosphere(lake){
 const counts=[394,266,2886,255,16]
 const points=[],attrib=[],r=randFactory(6184)
 for(let kind=0;kind<counts.length;kind++){
   for(let j=0;j<counts[kind];j++){
     let a=r(0,tau)
     let x=r(-15,15),y=r(.06,9.05),z=r(-13.5,13.5)
     if(kind===1){x=cos(a)*r(1.1,10.6);z=sin(a)*r(1.2,4.1);y=r(.115,2.67)}
     if(kind===3){x=r(.071,2.4)*cos(a);z=r(.071,2.31)*sin(a);y=r(.57,3.6)}
     if(kind===4){x=.235;y=2.77;z=-1.13}
     points.push(x,y,z);attrib.push(r(0,1),r(.1,1),kind,j)
   }
 }
 const u=lake.u
 Object.assign(u,makeUniforms({burst:new T.Vector4(0,0,0,-1e3),flurry:0,burstKind:0,beam:0}))
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('params',new T.Float32BufferAttribute(attrib,4))
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:common+particleVertex,fragmentShader:common+particlePixel,depthWrite:false,transparent:true})
 const p=new T.Points(g,m)
 p.frustumCulled=false;p.name='风物'
 lake.fx.add(p)
 const rain=[],params=[]
 const dropCount=lake.quality===0?5200:11200
 for(let j=0;j<dropCount;j++){
    let pos=[r(-16,14),r(0,10),r(-13,12)],v=r(.76,1.21)
    rain.push(...pos,...pos);params.push(v,0,v,1)
 }
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.Float32BufferAttribute(rain,3))
 lines.setAttribute('params',new T.Float32BufferAttribute(params,2))
 const rainMat=new T.ShaderMaterial({uniforms:u,vertexShader:common+`
   attribute vec2 params;
   varying float opacity;
   void main(){
     vec3 p=position;
     float d=fract(.1*p.y+time*.824*params.x);
     p.y=(1.-d)*9.74+params.y*(.192+.093*params.x);
     p.x+=2.216*d-.06*params.y+.063*sin(p.z+time*2.);
     p.z+=.315*d;
     opacity=(1.-params.y*.83)*rain*.566*fade(.0,.056,d)*fade(1.,.984,d);
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,fragmentShader:`
   varying float opacity;
   void main(){
      gl_FragColor=vec4(.83,.907,.965,opacity);
   }`,depthWrite:false,depthTest:false,transparent:true})
 const drizzle=new T.LineSegments(lines,rainMat)
 drizzle.name='骤雨'
 drizzle.frustumCulled=false
 drizzle.renderOrder=80
 lake.fx.add(drizzle)
 lake.dynamic.push(()=>{drizzle.visible=u.rain.value>.012})
 lake.puff=(point,time,kind=0)=>{
   u.burst.value.set(point.x,point.y,point.z,time);u.burstKind.value=kind
 }
}
