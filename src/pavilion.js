import {V,rgb,mul,up,tau,pi,cos,sin,polar,lerp,rng,times} from './math.js'
import {K,Batch} from './geo.js'
import {bar,fret,tileRoof,eaveBell,row} from './joinery.js'
import {plaque} from './plaques.js'

export const pavilion=V(.235,2,-1.13)
const turn=.074,sector=pi/3
function ring(i,r,h){return polar(i*sector+turn,r,h).add(pavilion)}
const gold=rgb(0xbb995c),red=rgb(0x984125),rail=rgb(0x80462b),wine=rgb(0x53271d)
const graphite=rgb(0x323c48),slate=rgb(0x64717d),stone=rgb(0xc3bca9)
function roof(i,u,v){
  const e=u*2-1,side=e*e
  const radial=.026+1.359*v+.041*side*v**4
  const y=1.315+.855*(1-v)**1.97+.026*v**7+(.09*side+.103*side**3.2)*v**2.3
  return ring(i,radial,y).lerp(ring(i+1,radial,y),u)
}
export function buildPavilion(add){
 const g=new Batch()
 // Concentric dressed-stone courses. Keep the same six draws from the
 // shared seed to preserve the positions of every tree and flower.
 for(const [r1,r2,h1,h2,shade] of [[1.02,.99,-.32,-.16,.67],[.99,1.02,-.16,-.124,.83],[1.04,1.045,-.124,-.072,.93],[1.02,1.031,-.072,-.052,.78],[1.072,1.072,-.052,-.017,.92],[1.072,1.057,-.017,0,1]]){
   times(6,i=>{
     const slab=(u,v)=>ring(i,lerp(r1,r2,v),lerp(h1,h2,v)).lerp(ring(i+1,lerp(r1,r2,v),lerp(h1,h2,v)),u)
     g.patch(1,1,slab,mul(stone,shade),K.stone,true)
     if(h1<-.06)for(let t of [.25,.75])g.line(slab(t,0),slab(t,1),.0035,mul(stone,.55),K.stone,4)
     if(!h2){
       const c=mul(stone,rng(.89,1.02))
       g.patch(1,1,(u,v)=>ring(i,r2,0).lerp(ring(i+1,r2,0),u).lerp(ring(0,0,0),v),c,K.stone,true,()=>up)
       for(let r of [.437,.469,.95])bar(g,ring(i,r,.002),ring(i+1,r,.002),.004,.014,slate,K.stone)
       bar(g,ring(i,.468,.001),ring(i,.957,.001),.003,.008,mul(stone,.63),K.stone)
       const petal=(t,side)=>ring(i+.5+side*.235*sin(t*pi),.068+.284*t,.005)
       for(let s of [-1,1])g.tube(row(12,t=>petal(t,s)),.006,slate,K.stone,5)
     }
   })
 }
 for(let i=0;i<6;i++){
   const a=turn+i*sector,at=(h,r=.797)=>ring(i,r,h)
   const along=(h,t,r=.797)=>at(h,r).lerp(ring(i+1,r,h),t)
   const out=polar(a+sector/2)
   const column=(h0,h1,r1,r2,col,k=K.lacquer)=>g.line(at(h0),at(h1),r1,col,k,16,r2,true)
   for(const [h0,h1,r1,r2,col] of [[0,.034,.093,.093,.78],[.034,.053,.092,.073,.9],[.053,.083,.075,.08,.86],[.083,.109,.082,.058,1],[.109,.124,.064,.064,.8]])column(h0,h1,r1,r2,mul(stone,col),K.stone)
   column(.124,1.326,.049,.043,red)
   column(.124,.158,.054,.054,wine)
   column(.159,.169,.053,.053,gold,K.brass)
   column(1.082,1.155,.057,.057,wine)
   for(const [h,w,d,c] of [[1.149,.048,.084,rail],[1.184,.016,.089,red],[1.232,.083,.082,wine],[1.282,.023,.098,rail]]){
     bar(g,along(h,0),along(h,1),w,d,c,K.timber)
   }
   // Short cantilevers, polygonal purlins, and a shaped hanging valance.
   bar(g,at(1.284,.547),at(1.312,1.138),.065,.096,wine,K.timber)
   bar(g,at(1.318,.779),at(1.407,1.389),.057,.066,rail,K.timber)
   bar(g,along(1.274,0,1.051),along(1.274,1,1.051),.047,.061,wine,K.timber)
   bar(g,at(1.36,.752),at(1.735,.22),.062,.055,wine,K.timber)
   g.box(at(1.337),V(.115,.095,.119),red,K.lacquer,a)
   fret(g,(t,h)=>along(1.136+h,t),.797,.244,wine,rail)
   if(i===1)plaque(g,along(1.102,.5).addScaledVector(out,.052),out,'听雨亭',.413,.135)
   // A curved, sloping backrest surrounds four bays. The other two bays
   // face the stairs and have no orphaned rails, posts or hanging rods.
   if(i>=2){
     const seat=(t,y,r)=>along(y,t,r)
     for(let t of [.115,.885]){
       bar(g,seat(t,0,.79),seat(t,.194,.79),.056,.06,wine,K.timber,out)
       bar(g,seat(t,.04,.79),seat(t,.184,.684),.031,.04,rail,K.timber)
     }
     for(let [r,h,w,d,c] of [[.774,.13,.035,.098,wine],[.787,.181,.042,.219,rail],[.694,.191,.027,.037,red],[.879,.229,.034,.04,wine],[.982,.447,.039,.061,red],[.975,.412,.017,.04,wine]]){
       const gap=r>.92?.0:.044
       bar(g,seat(gap,h,r),seat(1-gap,h,r),w,d,c,K.timber)
     }
     for(let j=0;j<=8;j++){
       const t=.047+j*.906/8
       bar(g,seat(t,.197,.858),seat(t,.433,.981),j%4?.017:.036,.027,j%4?rail:wine,K.timber)
     }
   }
   const top=(u,v)=>roof(i,u,v)
   g.patch(18,11,(u,v)=>top(u,v).addScaledVector(up,-.044),rgb(0x593528),K.lacquer,true)
   times(13,j=>{
     const p=v=>top((j+.5)/13,v).addScaledVector(up,-.06)
     for(let k=0;k<4;k++)bar(g,p(.344+k*.162),p(.506+k*.162),.027,.03,rail,K.timber)
   })
   tileRoof(g,top,17,10,slate,1)
   for(const [d,r,c,k] of [[-.012,.022,graphite,K.roof],[-.039,.018,wine,K.lacquer],[-.066,.013,rail,K.lacquer]]){
     g.tube(row(34,u=>top(u,1).addScaledVector(up,d)),r,c,k,7)
   }
   const spine=row(21,v=>top(0,v).addScaledVector(up,.03))
   const edge=spine.at(-1)
   spine.push(edge.clone().add(polar(a,.058,.058)),edge.clone().add(polar(a,.089,.138)))
   g.tube(spine,spine.map((_,j)=>j===23?.009:j===22?.037:.036+.014*j/21),graphite,K.roof,10,true)
   g.tube(spine.map(p=>p.clone().addScaledVector(up,.037)),.01,slate,K.roof,6)
   eaveBell(g,top(0,.96).addScaledVector(up,-.055),.86)
 }
 // Turned ceramic finial with a narrow collar and a bronze pearl.
 for(const [h1,h2,r1,r2,c] of [[2.13,2.185,.117,.144,graphite],[2.185,2.212,.148,.147,slate],[2.212,2.25,.139,.081,graphite],[2.25,2.295,.081,.056,gold],[2.295,2.303,.079,.08,graphite]]){
   g.line(ring(0,0,h1),ring(0,0,h2),r1,c,c===gold?K.brass:K.roof,20,r2,true)
 }
 g.ell(ring(0,0,2.378),V(.092,.098,.092),rgb(0x867256),K.brass,20,12)
 g.ell(ring(0,0,2.478),.03,gold,K.brass,12,6)
 return add(g,'听雨亭')
}
