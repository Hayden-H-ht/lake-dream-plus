import {V,rgb,mul,up,pi,polar,lerp} from './math.js'
import {K,Batch} from './geo.js'
import {bar,tileRoof,eaveBell,row} from './joinery.js'
import {plaque} from './plaques.js'

// The pavilion stays at the original physics and camera anchor. The rebuilt
// shell is deliberately calmer, with six clear posts and one readable roof.
export const pavilion=V(.235,2,-1.13)
const turn=.074,sector=pi/3
const gold=rgb(0xc49a5a),red=rgb(0x934126),dark=rgb(0x55271e),wood=rgb(0x6e3828)
const rail=rgb(0x9e4b2f),slate=rgb(0x5d6b79),ink=rgb(0x293541),stone=rgb(0xc2b9a6)
function ring(i,r,h){return polar(i*sector+turn,r,h).add(pavilion)}
function point(i,r,h,t=.5){return ring(i,r,h).lerp(ring(i+1,r,h),t)}
function roof(i,u,v){
 const t=2*u-1
 const r=.018+1.235*v+.047*t*t*v**3
 const y=1.43+.956*(1-v)**2.23+.043*v**7+.105*Math.abs(t)**4*v**1.62
 return ring(i,r,y).lerp(ring(i+1,r,y),u)
}
function hexCourse(g,r1,r2,h1,h2,col){
 for(let i=0;i<6;i++){
   const a=(u,v)=>point(i,lerp(r1,r2,v),lerp(h1,h2,v),u)
   g.patch(1,1,a,col,K.stone,true)
 }
}
function post(g,i){
 const base=ring(i,.735,.015),top=ring(i,.735,1.235)
 g.line(base,ring(i,.735,.095),.091,mul(stone,.82),K.stone,12,.083,true)
 g.line(ring(i,.735,.095),ring(i,.735,.12),.076,stone,K.stone,12,.061,true)
 g.line(ring(i,.735,.12),top,.052,red,K.timber,14,.044,true)
 g.line(ring(i,.735,1.205),top,.064,dark,K.timber,10,.053,true)
 g.box(ring(i,.735,1.242),V(.135,.056,.135),dark,K.timber,i*sector+turn)
 g.box(ring(i,.735,1.276),V(.17,.027,.17),gold,K.brass,i*sector+turn)
}
function lowRail(g,i){
 const a=ring(i,.735,.34),b=ring(i+1,.735,.34)
 bar(g,a,b,.052,.067,dark,K.timber)
 const c=ring(i,.735,.78),d=ring(i+1,.735,.78)
 bar(g,c,d,.043,.055,rail,K.timber)
 for(let j=1;j<5;j++){
   const t=j/5,p=a.clone().lerp(b,t),q=c.clone().lerp(d,t)
   bar(g,p,q,.022,.032,j===2?gold:rail,K.timber)
 }
 bar(g,a.clone().addScaledVector(up,.14),b.clone().addScaledVector(up,.14),.029,.047,wood,K.timber)
}
function bench(g,i){
 const a=ring(i,.55,.205),b=ring(i+1,.55,.205)
 bar(g,a,b,.071,.30,wood,K.timber)
 const backA=ring(i,.61,.46),backB=ring(i+1,.61,.46)
 bar(g,backA,backB,.038,.046,rail,K.timber)
 for(const t of [.15,.5,.85]){
   const p=a.clone().lerp(b,t),q=backA.clone().lerp(backB,t)
   bar(g,p,q,.027,.035,dark,K.timber)
 }
}
export function buildPavilion(add){
 const g=new Batch()
 // Three restrained hexagonal courses give the pavilion a solid landing.
 hexCourse(g,1.03,.985,-.31,-.17,mul(stone,.74))
 hexCourse(g,.985,1.015,-.17,-.11,mul(stone,.9))
 hexCourse(g,1.048,1.048,-.11,-.015,stone)
 for(let i=0;i<6;i++)bar(g,ring(i,1.048,-.008),ring(i+1,1.048,-.008),.012,.018,mul(stone,.55),K.stone)
 for(let i=0;i<6;i++)post(g,i)
 // Four sides receive a low gallery rail. The two stair-facing sides stay
 // open so the entrance reads clearly from the authored camera.
 for(let i=2;i<6;i++){lowRail(g,i);bench(g,i)}
 for(let i=0;i<6;i++){
   const a=ring(i,.735,1.286),b=ring(i+1,.735,1.286)
   bar(g,a,b,.058,.084,dark,K.timber)
   bar(g,a.clone().addScaledVector(up,.017),ring(i,1.18,1.43),.046,.068,wood,K.timber)
   bar(g,b.clone().addScaledVector(up,.017),ring(i+1,1.18,1.43),.046,.068,wood,K.timber)
 }
 // Openwork apron under the eave on the four enclosed sides.
 for(let i=2;i<6;i++){
   const a=ring(i,.735,1.12),b=ring(i+1,.735,1.12)
   for(let j=1;j<5;j++){
     const t=j/5,p=a.clone().lerp(b,t),q=p.clone().addScaledVector(up,.18)
     bar(g,p,q,.015,.026,j===2?gold:rail,K.timber)
   }
   bar(g,a.clone().addScaledVector(up,.18),b.clone().addScaledVector(up,.18),.022,.035,rail,K.timber)
 }
 // One coherent six-sided cap with quiet courses and a dark underside.
 for(let i=0;i<6;i++){
   const surface=(u,v)=>roof(i,u,v)
   g.patch(18,10,(u,v)=>surface(u,v).addScaledVector(up,-.047),rgb(0x4b2b27),K.lacquer,true)
   tileRoof(g,surface,13,8,slate,.92)
   g.tube(row(34,u=>surface(u,1).addScaledVector(up,-.015)),.024,ink,K.roof,8)
   g.tube(row(34,u=>surface(u,1).addScaledVector(up,-.053)),.014,rail,K.lacquer,7)
   const ridge=row(22,v=>surface(0,v).addScaledVector(up,.026))
   g.tube(ridge,ridge.map((_,j)=>.031+.012*j/21),ink,K.roof,8,true)
   g.tube(ridge.map(p=>p.clone().addScaledVector(up,.035)),.008,gold,K.brass,5)
   if(i===0||i===1)eaveBell(g,surface(i===0?1:0,.94).addScaledVector(up,-.08),.66)
 }
 // Small turned finial, sized to finish the roof rather than dominate it.
 g.ell(ring(0,0,2.37),V(.105,.055,.105),ink,K.roof,16,8)
 g.ell(ring(0,0,2.425),V(.072,.076,.072),gold,K.brass,16,10)
 g.ell(ring(0,0,2.515),V(.033,.065,.033),gold,K.gold,12,8)
 g.ell(ring(0,0,2.585),.023,ink,K.roof,10,6)
 const face=polar(turn+sector/2)
 plaque(g,point(1,.792,1.045,.5).addScaledVector(face,.047),face,'听雨亭',.39,.13)
 return add(g,'听雨亭')
}
