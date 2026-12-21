import {V,T,rgb,mul,mix,up,tau,pi,cos,sin,polar,lerp,smooth,clamp,rng,times} from './math.js'
import {K,Batch} from './geo.js'

export const pavilion=V(.235,2,-1.13)
const turn=.074, sector=pi/3
function ring(i,r,h){return polar(i*sector+turn,r,h).add(pavilion)}
const gold=rgb(0xb99051), red=rgb(0x973524), rail=rgb(0x9f4130), wine=rgb(0x582323)
const graphite=rgb(0x353e4b), slate=rgb(0x656e7b), stone=rgb(0xb7b3a2)
function roof(i,u,v){
  const e=u*2-1,side=e*e
  let p=ring(i,1,0).lerp(ring(i+1,1,0),u).sub(pavilion)
  let radial=.031+1.355*v+.051*side*v**4
  let y=1.215+1.006*(1-v)**2.37+.042*v**8
      +(.142*side+.145*side**3.2)*v**1.75
  return p.multiplyScalar(radial).addScaledVector(up,y).add(pavilion)
}
export function buildPavilion(add){
 const g=new Batch()
 // Carved double stone plinth with a projecting drip edge.
 for(const [r1,r2,h1,h2,shade] of [[1.02,.99,-.32,-.16,.67],[.99,1.02,-.16,-.124,.83],[1.04,1.045,-.124,-.072,.93],[1.02,1.031,-.072,-.052,.78],[1.072,1.072,-.052,-.017,.92],[1.072,1.057,-.017,0,1]]){
   times(6,i=>{
     g.patch(1,1,(u,v)=>ring(i,lerp(r1,r2,v),lerp(h1,h2,v)).lerp(ring(i+1,lerp(r1,r2,v),lerp(h1,h2,v)),u),mul(stone,shade),K.stone,true)
     if(!h2){
       const c=mul(stone,rng(.89,1.02))
       g.patch(8,4,(u,v)=>ring(i,r2,0).lerp(ring(i+1,r2,0),u).lerp(ring(0,.002,0),v),c,K.stone,true)
     }
   })
 }
 for(let i=0;i<6;i++){
   const at=(h,r=.797)=>ring(i,r,h)
   const along=(h,t,r=.797)=>at(h,r).lerp(ring(i+1,r,h),t)
   const column=(h0,h1,r1,r2,col,k=K.red)=>g.line(at(h0),at(h1),r1,col,k,16,r2,true)
   column(0,.072,.085,.085,mul(stone,.72),K.stone)
   column(.072,.09,.085,.071,stone,K.stone)
   column(.09,.112,.07,.068,mul(stone,.75),K.stone)
   column(.112,1.17,.052,.047,red)
   column(.11,.15,.056,.056,wine)
   column(.154,.164,.053,.053,gold,K.gold)
   column(1.003,1.021,.055,.055,gold,K.gold)
   column(1.021,1.09,.068,.072,wine)
   for(let j=0;j<3;j++){
     const r=.137+j*.046
     g.box(at(1.078+j*.055),V(r,.052,r),j===1?rail:wine,K.red,i*sector+turn)
     g.beam(at(1.09+j*.056,.68),at(1.09+j*.056,.925+j*.09),.044,.075,red,K.red)
   }
   for(const [h,b,w,d,c,k] of [[1.085,0,.044,.074,red,K.red],[1.122,0,.014,.079,gold,K.gold],[1.168,0,.074,.085,wine,K.red],[1.225,0,.025,.092,rail,K.red]]){
     g.beam(along(h,b),along(h,1-b),w,d,c,k)
   }
   for(const side of [0,1]){
     let curve=t=>along(.87+.21*(1-(1-t)**2),side+(1-2*side)*.28*t)
     g.tube(Array.from({length:10},(_,j)=>curve(j/9)),.023,rail,K.red,7)
     for(let j=1;j<5;j++){
       let a=curve(j/5)
       g.line(a,V(a.x,pavilion.y+1.085,a.z),.014,red,K.red,5)
     }
   }
   // Two adjacent spans are open at the stair landing.
   if(i!==0 && i!==1){
     for(const [h,d,w,c] of [[.147,.083,.062,wine],[.205,.113,.048,red],[.362,.044,.027,rail],[.403,.057,.044,red]]){
       g.beam(along(h,.04),along(h,.96),w,d,c,K.red)
     }
     for(let j=1;j<8;j++){
       let t=j/8
       
       g.line(along(.205,t),along(.38,t),.014,j%2?red:rail,K.red,6)
     }
   }
   // Underside with visible battens and beams.
   g.patch(16,16,(u,v)=>roof(i,u,.99*v).addScaledVector(up,-.054),rgb(0x55332b),K.red,true)
   times(15,j=>{
      const u=(j+.5)/15
      g.tube(Array.from({length:10},(_,l)=>roof(i,u,.47+.52*l/9).addScaledVector(up,-.081)),.019,j%2?red:wine,K.red,6)
   })
   const count=23
   // A folded profile per roof tile keeps row highlights visible when the camera moves.
   g.patch(count*6,32,(u,v)=>{
     let p=roof(i,u,v)
     return p.addScaledVector(up,.023*(.5+.5*cos(u*tau*count))**2.1*v**.64)
   },(u,v)=>mul(slate,(.91+.09*cos(u*tau*count))*(.68+.32*v)),K.roof)
   for(let j=0;j<=count;j++){
     let u=j/count,p=roof(i,u,1)
     g.ell(p,V(.024,.025,.024),graphite,K.roof,7,4)
     g.ell(p.clone().add(p.clone().sub(pavilion).setY(0).normalize().multiplyScalar(.02)),.011,slate,K.roof,5,3)
   }
   for(const [a,r,c] of [[-.024,.03,graphite],[-.063,.012,slate],[-.085,.012,wine]]){
     g.tube(Array.from({length:37},(_,l)=>roof(i,l/36,1).addScaledVector(up,a)),r,c,K.roof,8)
   }
   let spine=[]
   for(let l=0;l<=30;l++)spine.push(roof(i,0,l/30).addScaledVector(up,.025))
   let edge=spine[30]
   spine.push(edge.clone().add(polar(i*sector+turn,.052,.068)),edge.clone().add(polar(i*sector+turn,.092,.16)))
   g.tube(spine,spine.map((_,j)=>j===32?.005:j===31?.036:.044+.017*j/30),graphite,K.roof,10,true)
   g.tube(spine.slice(0,31).map(p=>p.clone().addScaledVector(up,.049)),.011,slate,K.roof,6)
   const hang=roof(i,0,.95)
   g.line(hang,hang.clone().addScaledVector(up,-.19),.0055,wine,K.red,5)
   g.line(hang.clone().addScaledVector(up,-.18),hang.clone().addScaledVector(up,-.23),.014,gold,K.gold,8,.033,true)
   g.line(hang.clone().addScaledVector(up,-.23),hang.clone().addScaledVector(up,-.32),.006,red,K.red)
 }
 for(let [h,r,s,col] of [[2.17,.115,.065,graphite],[2.22,.11,.023,gold],[2.265,.077,.06,graphite],[2.347,.096,.123,rgb(0x756451)],[2.45,.048,.02,gold],[2.49,.028,.054,gold]])g.ell(ring(0,0,h),V(r,s,r),col,K.gold,18,10)
 // High-resolution joinery pass. Each bay gets a compact bracket set below
 // the eave, visible rafters on the underside, and a carved baluster rhythm.
 for(let i=0;i<6;i++){
   const a=i*sector+turn
   const p=ring(i,.797,1.08)
   const radial=polar(a)
   const side=polar(a+pi*.5)
   g.box(p.clone().addScaledVector(up,.018),V(.16,.032,.068),wine,K.red,a)
   g.beam(p.clone().addScaledVector(radial,-.13).addScaledVector(up,.042),p.clone().addScaledVector(radial,.21).addScaledVector(up,.042),.021,.048,red,K.red)
   g.beam(p.clone().addScaledVector(side,-.11).addScaledVector(up,.072),p.clone().addScaledVector(side,.11).addScaledVector(up,.072),.014,.038,gold,K.gold)
   g.box(p.clone().addScaledVector(up,.115),V(.062,.027,.11),rail,K.red,a)
   const bell=ring(i,.99,.94)
   g.line(bell,bell.clone().addScaledVector(up,-.13),.005,wine,K.red,5)
   g.ell(bell.clone().addScaledVector(up,-.15),V(.022,.029,.022),gold,K.gold,7,5)
   for(let j=1;j<5;j++){
     const u=j/5
     const q=ring(i,.797,.15).lerp(ring(i+1,.797,.15),u)
     g.line(q,q.clone().addScaledVector(up,.38),.012,j%2?rail:wine,K.red,5)
   }
 }
 for(let i=0;i<6;i++){
   const a=i*sector+turn
   const e=ring(i,1.38,1.18)
   g.tube([e.clone().addScaledVector(up,-.03),e.clone().addScaledVector(up,.03)],.037,graphite,K.roof,8)
   g.ell(e.clone().addScaledVector(up,.04),.027,slate,K.roof,7,4)
 }
 return add(g,'听雨亭')
}
