import {T,V,randFactory,pi,tau,cos,sin,smooth,clamp,makeUniforms} from './math.js'
import {spout,hub,gate} from './mill.js'
import {tower,tea} from './architecture.js'

// Projected mist, tea steam, glittering splashes and local warm light halos.
// Points are depth-tested against the exact scene, so banks can hide them.
export function effects(lake){
 const n=2318
 const g=new T.BufferGeometry(),p=new Float32Array(n*3),color=new Float32Array(n*4),meta=new Float32Array(n*2)
 g.setAttribute('position',new T.BufferAttribute(p,3))
 g.setAttribute('tint',new T.BufferAttribute(color,4))
 g.setAttribute('params',new T.BufferAttribute(meta,2))
 const m=new T.ShaderMaterial({uniforms:lake.u,vertexShader:`
   attribute vec4 tint;
   attribute vec2 params;
   varying vec4 hue;
   varying float kind;
   uniform float span;
   uniform vec2 resolution;
   void main(){
     hue=tint;kind=params.y;
     gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
     gl_PointSize=max(1.4,params.x*resolution.y/span);
   }`,
   fragmentShader:`
    varying vec4 hue;
    varying float kind;
    void main(){
      float d=length(gl_PointCoord-.5)*2.;
      float alpha=kind<.5 ? 1.-smoothstep(.31,1.,d) : exp(-d*d*5.3)*(1.-smoothstep(.8,1.,d));
      gl_FragColor=vec4(hue.rgb,hue.a*alpha);
    }`,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 const obj=new T.Points(g,m)
 obj.frustumCulled=false
 obj.name='水花和灯晕'
 lake.fx.add(obj)
 let count=0
 function add(x,y,z,size,red,green,blue,a,kind=1){
   if(a<.007||count>=n)return
   const i=3*count,j=4*count
   p[i]=x;p[i+1]=y;p[i+2]=z
   color[j]=red;color[j+1]=green;color[j+2]=blue;color[j+3]=a
   meta[2*count]=size;meta[2*count+1]=kind
   count++
 }
 let bursts=[],seq=1
 function burst(t,p,type,speed){
   const r=randFactory(31951+seq++),power=clamp(speed*.223,.48,1.48)
   const n=type==='nibble'?9:type==='land'?18:type==='gold'?23:type==='dew'?11:41
   for(let i=0;i<n;i++){
     const a=r(0,tau),d=r(.136,1.813)*power
     bursts.push({x:p.x+.031*cos(a),y:p.y,z:p.z+.031*sin(a),t:t+r(0,.034),type,
       vx:cos(a)*d,vz:sin(a)*d,vy:r(.718,2.431)*power,s:r(.012,.066),id:i})
   }
   if(bursts.length>936)bursts.splice(0,bursts.length-936)
 }
 const clear=()=>{bursts=[];seq=1}
 function draw(t,game){
   count=0
   bursts=bursts.filter(b=>t-b.t<1.337)
   const u=lake.u
   for(let b of bursts){
     const age=t-b.t
     if(age<0)continue
     if(b.type==='gold'){
       const rise=1-Math.exp(-age*2.36)
       const x=b.x+rise*b.vx*.61+.06*sin(b.id+age*4)
       const z=b.z+rise*b.vz*.61
       const y=b.y+rise*b.vy*.43+.047*sin(age*5+b.id)
       const a=smooth(0,.216,age)*smooth(1.314,.616,age)*(.47+.35*sin(age*6.7+b.id))
       add(x,y,z,.027+b.s*.34,1,.866,.483,a,0)
       add(x,y,z,.106+b.s*.52,1,.571,.274,a*.332)
       continue
     }
     let x=b.x+b.vx*age,z=b.z+b.vz*age,y=b.y+age*(b.vy-4.905*age)
     if(y<-.007)continue
     const fade=smooth(.809,.267,age)
     if(b.type==='splash')add(x,y,z,b.s,.512,.78,1.,.746*fade,0)
     if(b.type==='nibble')add(x,y,z,b.s*.594,.612,.89,1.,.551*fade,0)
     if(b.type==='dew')add(x,y,z,.013+b.s*.32,.806,.947,1.,.801*fade,0)
     if(b.type==='ice')add(x,y,z,b.s*1.47,.69,.862,1,.85*fade,0)
     if(b.type==='land')add(x,y,z,b.s,.96,.573,.239,.555*fade)
   }
   for(let q of lake.crumbs||[]){
      const age=t-q.t
      const f=clamp(age/.353),power=(q.eaten?smooth(.237,0,t-q.eaten):smooth(0,1,q.until-t))
      for(let i=0;i<4;i++){
        const phase=q.i*2.34+i*2.41+q.id*.347
        const r=(.04+.039*i)*(.4+f*.6)
        const x=q.x+r*cos(phase)+.018*sin(phase+age*2)
        const z=q.z+r*sin(phase)+.025*cos(phase+age*1.837)
        const y=.015+.004*cos(phase+age*4)+(.322+.07*i)*(1-f*f)
        add(x,y,z,.05+.012*sin(phase),1,.66,.257,.82*power,0)
        add(x,y,z,.112,1,.601,.278,.16*power)
      }
   }
   if(game.aim){
      const arc=game.aim
      for(let j=0;j<=18;j++){
         let f=j/18
         const q=arc.at(f)
         const a=.792-.461*(.5+.5*cos(f*13.4-t*8.75))
         const size=Math.max(.047,lake.u.span.value*.0056)
         add(q.x,q.y,q.z,size,.978,.91,.691,a,0)
         add(q.x,q.y,q.z,size*2.115,.937,.772,.369,.29*a)
      }
      const end=arc.at(1)
      for(let j=0;j<54;j++){
        const phase=j*tau/54+t*.632,r=.216+.019*sin(t*3.66)
        add(end.x+r*cos(phase),.018,end.z+r*sin(phase),.047,.917,.863,.642,.8,0)
      }
   }
   for(let a of game.world.items){
      const flight=a.cast
      const age=t-a.born
      if(!flight||age<0||age>flight.duration+.174||a.wet||game.world.drag?.item===a)continue
      for(let i=0;i<11;i++){
         const f=(age-.013*i)/flight.duration
         if(f<0||f>1)continue
         const q=flight.at(f)
         add(q.x,q.y,q.z,a.r*(1.161-.072*i),.753,.897,1.,.269*(1-i/11),1)
      }
   }
   let dusk=u.dusk.value
   const lamp=(x,y,z,r=1,light=dusk)=>{
      let a=light*(.9+.1*sin(2.7*t+x*2.138))
      if(a<=.015)return
      let off=lake.u.eye.value
      add(x+off.x*.116,y+off.y*.116,z+off.z*.116,r*.96,1.,.329,.071,.573*a)
      add(x+off.x*.21,y+off.y*.21,z+off.z*.21,r*1.68,1.,.314,.082,.117*a)
   }
   const illum=Math.max(u.teaLight.value,dusk)
   if(game.door>.112){
     for(let j=0;j<38;j++){
       let a=(j/38+t*.364)%1
       let x=tea.x+.146+.127*a*sin(a*6.35+t*.92+j*.009)
       let h=tea.y+.561+a*.693
       add(x,h,tea.z+.613+a*.09,.049+.179*a,1.,.874,.619,.138*(1-a)*game.door)
     }
   }
   for(let s of [-1,1]){
     for(let j of [-1,1]){
        lamp(tea.x+s*1.353,tea.y+1.113,tea.z+j*1.308,1.111,illum)
        lamp(tower.x+s*1.331,tower.y+1.03,tower.z+j*.558,.909,Math.max(dusk,u.towerLight.value))
     }
   }
   lamp(6.199,1.212,-.691,.858)
   lamp(7.069,1.212,1.492,.91)
   for(let s of [-1,1])lamp(gate.x+s*.884,gate.y+1.023,gate.z-.312,.884)
   const flow=game.world.flowAmount
   if(flow>.001){
      // The stream follows a ballistic arc from the open end of the bamboo.
      // At contact it splits into separate arcs falling off the buckets.
      for(let j=0;j<286;j++){
        const f=(j*.01247+t*3.313)%1,age=.338*f
        const x=spout.x+.017+.039*cos(32.1*j)+.984*age
        const z=spout.z-.086+.044*sin(j*16.397)-.192*age
        const y=spout.y-.052-.365*age-4.905*age*age
        add(x,y,z,.067+.034*cos(5.23*j),.55,.779,.847,.146*flow*(1-.49*dusk),j%3?1:0)
      }
      for(let j=0;j<241;j++){
        const f=(j*.073+t*1.755)%1,age=.594*f
        const x=hub.x-.72+.376*age*sin(1.618*j)-.341*age
        const z=hub.z+.162*sin(.82*j)+.294*age*cos(6.728*j)
        const y=1.221+(.31+.464*sin(j*7.18))*age-4.905*age*age
        if(y>0)add(x,y,z,.038+.021*sin(j*26.774),.654,.831,1.,.461*flow*(1-.336*dusk),0)
        else add(x,.047+.086*sin(j*2.3+t*13.8),z,.173,.516,.79,.926,.122*flow*(1-.336*dusk))
      }
   }
   const {boat}=game
   for(let dx of [-1,1]){
     let q=V(1.048*dx,.616,.132).applyQuaternion(boat.quaternion).add(boat.position)
     lamp(q.x,q.y,q.z,.814,dusk)
   }
   for(let a of game.world.items)if(a.type==='light'){
      let q=a.body.position
      lamp(q.x,q.y+.141,q.z,.923,1)
      add(q.x,q.y+.142,q.z,.289,1.,.627,.163,.886)
   }
   g.setDrawRange(0,count)
   for(let a of Object.values(g.attributes))a.needsUpdate=true
 }
 return {burst,draw,clear}
}
