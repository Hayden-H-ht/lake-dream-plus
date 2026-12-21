import {V,T,up,pi,tau,sin,cos,polar,mix,mul,rgb,times,clamp,smooth,lerp,randFactory} from './math.js'
import {Batch,K} from './geo.js'
import {stone} from './land.js'
import {lantern} from './architecture.js'

// The west-facing end of the mill's axle is in the upstream bank. The wheel
// rotates in the XY plane with its open buckets under the tip of the flume.
export const hub=V(-.248,.854,-3.829)
export const gate=V(3.785,.424,-3.443)
export const spout=V(-1.203,1.876,-3.783)
const walnut=rgb(0x67391e),oak=rgb(0x9c6534),deep=rgb(0x4c281c),white=rgb(0xe8e2cf),slate=rgb(0x73787a),
      tile=rgb(0x3b4858),black=rgb(0x2c303d),bronze=rgb(0xc59655),red=rgb(0xa33220),moss=rgb(0x63602b)
const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
function stoneWalk(g){
 for(let j=0;j<15;j++){
   let x=gate.x-1.82+j*.266
   g.box(V(x,gate.y-.055,gate.z-.09),V(.263,.109,1.214),mul(white,.79+.032*cos(j*5.2)),K.stone)
   g.box(V(x,.08,gate.z-.09),V(.264,.473,1.09),mul(slate,.767+.106*sin(j*1.689)),K.stone)
 }
 for(let j=0;j<4;j++)g.box(gate.clone().add(V(0,-.084-j*.105,-.754-.176*j)),V(1.048,.14,.213),mul(white,.789),K.stone)
}
// Brick sill, lime plaster, tile-capped wall and double folding moon door.
function moon(add){
 const g=new Batch(),trim=new Batch(),light=new Batch(),leaves=[]
 stoneWalk(g)
 const at=(x,y,z=0)=>gate.clone().add(V(x,y,z))
 const center=.663,r=.622
 for(let side of [-1,1]){
   const pane=new Batch()
   const loc=(a,yOff=0,z=0)=>V(side*(r*cos(a)-r),r*sin(a)+yOff,z)
   const hinge=at(side*r,center,-.028)
   const circle=(a,d=r,z=0)=>at(cos(a)*d,sin(a)*d+center,z)
   const edge=(f,d=0)=>1.513+.143*cos((f+.1)*tau*.81)+.081*f
   // Use a curved cut-out through the full thickness of the wall.
   for(let sign of [-1,1]){
      g.patch(28,1,(u,v)=>{
         let y=center+sign*r*sin(u*pi*.5)
         return at(side*lerp(r*cos(u*pi*.5),r+.052,v),y,-.094)
      },white,K.stone,side*sign<0)
      g.patch(28,1,(u,v)=>{
         let y=center+sign*r*sin(u*pi*.5)
         return at(side*lerp(r*cos(u*pi*.5),r+.052,v),y,.094)
      },white,K.stone,side*sign>0)
   }
   const point=(a,d=r,z=0)=>at(side*d*cos((a-.5)*pi),center+d*sin((a-.5)*pi),z)
   g.patch(32,1,(u,v)=>point(u,r,(v-.5)*.196),slate,K.stone,side>0)
   g.box(at(.339*side,.021),V(.682,.042,.189),slate,K.stone)
   g.patch(22,1,(u,v)=>at(.337*side*u*2,lerp(center+r,edge(.337*u),v),-.094),white,K.stone,side>0)
   g.patch(22,1,(u,v)=>at(.337*side*u*2,lerp(center+r,edge(.337*u),v),.094),white,K.stone,side<0)
   // Surface normals on the outside of the garden wall face the wintry lake.
   for(let z of [-.094,.094]){
      g.patch(43,1,(u,v)=>at(side*lerp(.674,1.889,u),edge(lerp(.337,.9445,u))*v,z),white,K.stone,side*z<0)
      g.patch(51,1,(u,v)=>at(side*1.893*u,edge(.9465*u)-.037+.077*v,z*1.19),slate,K.stone,side*z<0)
      g.box(at(side*1.277,.089,z),V(1.221,.178,.041),slate,K.stone)
      g.box(at(side*1.276,.191,z),V(1.235,.051,.067),tile,K.stone)
      // Recessed quatrefoil window with an octagonal lattice.
      const c=1.291*side
      const window=(angle,radius,thickness)=>at(c+cos(angle)*radius,.768+sin(angle)*radius,z*thickness)
      const segments=8
      for(let i=0;i<segments;i++){
        let a=tau*(i+.5)/segments,b=tau*(i+1.5)/segments
        g.patch(1,1,(u,v)=>window(lerp(a,b,u),.281*v,1.044),rgb(0x2f393c),K.lacquer,z>0)
        trim.line(window(a,.286,1.163),window(b,.286,1.163),.028,slate,K.stone,7)
        let middle=window((a+b)/2,.13,1.216)
        trim.line(window(a,.265,1.216),middle,.011,white,K.stone,5)
        trim.line(middle,window(b,.265,1.216),.011,white,K.stone,5)
        trim.line(window(a,.156,1.216),window(b,.156,1.216),.013,white,K.stone,5)
        if(!(i%2))trim.line(window(a,0,1.216),window(a,.156,1.216),.012,white,K.stone,5)
      }
   }
   const cap=(u,v,off=0)=>at(side*1.946*u,edge(.973*u)+.118-.081*Math.abs(2*v-1)+off,(v-.5)*.613)
   trim.patch(128,6,(u,v)=>cap(u,v,.02*(.5+.5*cos(27*tau*u))**2),tile,K.roof,side>0)
   trim.tube(row(49,t=>cap(t,.5,.043)),.042,black,K.roof,8)
   for(let j=0;j<28;j++)for(let z of [0,1])trim.ell(cap(j/27,z,.002),.033,tile,K.roof,7,4)
   // Fine lime-brick scoring keeps the long flower-wall spans readable in
   // close views without changing the solid wall or its pickable name.
   for(let z of [-.116,.116]){
     for(let j=0;j<5;j++){
       const y=.31+j*.255
       trim.line(at(side*.935,y,z),at(side*1.823,y,z),.008,slate,K.stone,4)
     }
     for(let j=0;j<5;j++){
       const x=side*(1.02+j*.188)
       trim.line(at(x,.21,z),at(x,1.37,z),.007,slate,K.stone,4)
     }
   }
   trim.box(at(1.879*side,.792,0),V(.101,1.591,.224),slate,K.stone)
   trim.box(at(.884*side,1.289,-.211),V(.065,.061,.375),deep,K.lacquer)
   lantern(light,at(.884*side,1.023,-.312),.935)
   for(let sideZ of [-1,1]){
     trim.tube(row(36,u=>point(u,r+.045,.113*sideZ)),.069,tile,K.stone,9)
     trim.tube(row(36,u=>point(u,r+.061,.165*sideZ)),.018,slate,K.stone,6)
   }
   // Semicircular wooden leaves rotate at opposed vertical pivots.
   for(let j=0;j<9;j++){
      const x0=r*j/9+.004,x1=r*(j+1)/9-.004
      for(let z of [-.026,.026])pane.patch(6,1,(u,v)=>{
         let x=lerp(x0,x1,u),y=Math.sqrt(Math.max(0,r*r-x*x))
         return V(side*(x-r),y*(2*v-1),z)
      },mul(red,.788+.077*cos(j*1.56)),K.lacquer,side*z<0)
   }
   for(let z of [-1,1]){
     for(let h of [-.277,.277]){
       pane.box(V(-side*.331,h,z*.031),V(.497,.044,.021),walnut,K.lacquer)
       for(let j=0;j<4;j++)pane.ell(V(-side*(.111+j*.144),h,z*.043),.013,bronze,K.gold,6,4)
     }
     pane.tube(row(28,t=>loc((t-.5)*pi,0,z*.027)),.022,walnut,K.lacquer,6)
     pane.box(V(-side*(r-.014),0,z*.03),V(.023,1.213,.028),deep,K.lacquer)
     pane.ell(V(-.533*side,.015,z*.049),V(.048,.058,.023),bronze,K.brass,12,8)
     pane.tube(row(19,t=>V(-.533*side+.048*sin(t*tau),-.041+.048*cos(t*tau),z*.079)),.009,bronze,K.gold,6)
   }
   let door=add(pane,'月扉')
   door.position.copy(hinge);leaves.push(door)
 }
 const rocks=new Batch()
 const random=randFactory(5163)
 for(let [x,z,w] of [[1.825,-3.144,.369],[5.56,-2.919,.679],[5.226,-3.617,.238],[2.312,-3.772,.226],[-1.678,-3.379,.451]]){
   times(7,j=>{
     const s=w*random(.396,.842)
     stone(rocks,x+random(-w,w),.098,z+random(-w,w),s*1.15,s*1.05,s,.396)
   })
 }
 add(rocks,'汀石');add(g,'月洞门');add(trim,'花墙');add(light,'月灯')
 return leaves
}
function mill(add){
 const base=new Batch(),w=new Batch()
 const cart=(angle,r,z=0)=>V(cos(angle)*r,sin(angle)*r,z)
 const pos=(x,y,z)=>hub.clone().add(V(x,y,z))
 for(let dz of [-.316,.312]){
   for(let s of [-1,1]){
     base.line(pos(s*.469,-.996,dz),pos(0,.109,dz),.061,walnut,K.lacquer,8)
     base.box(pos(s*.469,-.747,dz),V(.175,.487,.203),slate,K.stone)
   }
   base.box(pos(0,-.183,dz),V(.42,.075,.112),deep,K.lacquer)
   base.box(pos(0,.093,dz),V(.271,.071,.139),oak,K.lacquer)
   base.line(pos(0,0,dz-.08),pos(0,0,dz+.08),.116,deep,K.lacquer,12,.116,true)
 }
 for(let z of [-.187,.187]){
   for(let r of [.741,.681]){
     w.tube(row(50,t=>cart(t*tau,r,z)),.032,r>.7?oak:walnut,K.lacquer,6)
   }
   for(let j=0;j<12;j++){
     const a=j*tau/12
     w.line(cart(a,.059,z),cart(a,.765,z),.028,oak,K.lacquer,6,.023)
     w.line(cart(a,.35,z),cart(a+tau/12,.35,z),.016,walnut,K.lacquer,6)
     w.ell(cart(a,.718,z*1.16),.023,bronze,K.gold,7,4)
   }
 }
 for(let i=0;i<24;i++){
   let a=i*tau/24
   w.patch(1,1,(u,v)=>cart(a+.119*u,.673+.16*u,(v-.5)*.419),mul(oak,.745+(i%2)*.184),K.lacquer)
   w.line(cart(a+.119,.833,-.211),cart(a+.119,.833,.211),.018,deep,K.lacquer,6)
   w.line(cart(a,.673,-.211),cart(a,.673,.211),.014,walnut,K.lacquer,6)
 }
 // Each scoop gets a raised lip and a pair of side cheeks.  These small
 // members make the wheel read as a working Jiangnan water wheel instead of
 // a flat radial disk when the camera approaches it.
 for(let j=0;j<12;j++){
   const a=j*tau/12+.119
   for(let z of [-.236,.236]){
     w.line(cart(a,.605,z),cart(a,.842,z),.026,oak,K.lacquer,6)
     w.line(cart(a-.072,.842,z),cart(a+.072,.842,z),.019,bronze,K.brass,6)
   }
   w.line(cart(a-.072,.842,-.236),cart(a-.072,.842,.236),.016,walnut,K.lacquer,6)
   w.line(cart(a+.072,.842,-.236),cart(a+.072,.842,.236),.016,walnut,K.lacquer,6)
 }
 // Layered bronze bearings and a square oak key are visible on both cheeks.
 for(let z of [-.458,.458]){
   w.tube(row(32,t=>cart(t*tau,.181,z)),.031,bronze,K.brass,8)
   w.tube(row(32,t=>cart(t*tau,.122,z)),.015,black,K.lacquer,7)
   w.box(V(0,.0,z),V(.118,.118,.064),oak,K.lacquer,pi/4)
 }
 // A pair of trestle knees transfers the axle load into the mill frame.
 base.line(pos(-.44,-.94,-.41),pos(-.12,-.16,-.41),.045,deep,K.lacquer,7)
 base.line(pos(.44,-.94,-.41),pos(.12,-.16,-.41),.045,deep,K.lacquer,7)
 base.line(pos(-.44,-.94,.41),pos(-.12,-.16,.41),.045,deep,K.lacquer,7)
 base.line(pos(.44,-.94,.41),pos(.12,-.16,.41),.045,deep,K.lacquer,7)
 w.line(V(0,0,-.23),V(0,0,.23),.138,walnut,K.lacquer,12,.138,true)
 w.line(V(0,0,-.427),V(0,0,.427),.078,bronze,K.brass,10,.078,true)
 const mouth=spout.clone().add(V(-.027,-.049,0))
 const foot=V(-1.432,2.023,-2.744)
 base.line(foot,mouth,.112,moss,K.lacquer,10,.112,true)
 const tip=mouth.clone().add(V(.048,-.015,-.097))
 base.line(mouth,tip,.087,deep,K.lacquer,10,.087,true)
 for(let f of [.04,.34,.68,.96]){
   base.line(foot.clone().lerp(mouth,f-.023),foot.clone().lerp(mouth,f+.018),.123,oak,K.lacquer,10)
 }
 for(let x of [-1.497,-1.312])base.line(V(x,-.07,-3.531),V(-1.296,1.863,-3.462),.042,deep,K.lacquer,7)
 base.box(V(-1.293,1.791,-3.467),V(.47,.064,.411),walnut,K.lacquer)
 base.line(V(-1.456,.136,-2.751),foot,.138,moss,K.lacquer,10,.137,true)
 add(base,'竹引泉')
 let wheel=add(w,'水车')
 wheel.position.copy(hub)
 return wheel
}
export function millCourt(add){
 const doors=moon(add),wheel=mill(add)
 return {doors,wheel}
}
