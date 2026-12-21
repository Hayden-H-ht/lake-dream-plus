import {V,up,pi,tau,sin,cos,polar,mix,mul,rgb,times,lerp,randFactory} from './math.js'
import {Batch,K} from './geo.js'
import {lantern} from './architecture.js'
const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const wood=rgb(0x985536),deep=rgb(0x51281d),black=rgb(0x321e18),band=rgb(0xb28d5b),gold=rgb(0xe6a841)
export function wupeng(add){
 const g=new Batch(),oar=new Batch()
 const bow=(u,v)=>{
   let t=u*2-1
   return V(t*(1.169+.188*v),-.181+.334*v+.262*t**4,(.198+.185*v)*(1-.864*t**4))
 }
 // Slight rocker, raked bow, multiple overlapping lapstrakes and a raised deck.
 for(let side of [-1,1]){
   const hull=(u,v)=>{const p=bow(u,v);p.z*=side;return p}
   times(5,j=>{
     const col=mul(j===4?wood:deep,.76+.061*j)
     g.patch(32,2,(u,v)=>hull(u,(j+v)/5),col,K.lacquer,side<0)
     g.tube(row(32,u=>hull(u,j/5)),.009,black,K.lacquer,5)
   })
   for(let [v,r,c] of [[.744,.016,band],[1,.035,black],[1.066,.013,wood]])g.tube(row(32,u=>hull(u,v)),r,c,K.lacquer,7)
   // A second band is visible inside the boat.
   g.patch(32,1,(u,v)=>hull(u,.61+.39*v).add(V(0,0,-side*.032)),deep,K.lacquer,side>0)
 }
 times(21,i=>{
   g.patch(3,1,(u,v)=>{
      let p=bow((i+.013+.966*u)/21,.64)
      p.z*=2*v-1
      return p
   },mul(wood,.836+.148*cos(6.84*i)),K.lacquer,true)
 })
 for(let s of [-1,1]){
   g.box(V(1.26*s,.326,0),V(.12,.137,.192),wood,K.lacquer)
   g.box(V(.852*s,.174,0),V(.175,.046,.617),wood,K.lacquer)
 }
 // Split bamboo hoops support a dark indigo woven awning.
 const shell=(u,v)=>{
   const a=pi*v
   return V(-.656+1.383*u,.154+.613*sin(a)+.022*cos(tau*3*u),.348*cos(a))
 }
 for(let j=0;j<3;j++){
   g.patch(32,23,(u,v)=>{
      let p=shell((u+j)/3,v)
      p.y+=.006*cos(14*tau*u)
      return p
   },(u,v)=>mix(rgb(0x1e282e),rgb(0x455266),.55+.17*cos(14*tau*u)+.21*sin(29*pi*v)),K.roof)
 }
 for(let i=0;i<=6;i++){
   let u=i/6
   g.tube(row(23,v=>shell(u,v)),i%2?.012:.021,i%2?band:deep,K.lacquer,6)
   if(i%2===0)g.tube(row(23,v=>shell(u+.021,v)),.009,band,K.lacquer,6)
 }
 // Bamboo ribs are tied into the canopy at alternating stations.  The ribs
 // and their tiny lashings are separate from the hull so the floating body
 // and its physical center of mass stay unchanged.
 for(let i=0;i<=6;i++){
   const u=i/6
   const rib=row(18,v=>shell(u,v).add(V(0,.012,0)))
   g.tube(rib,.010,i%2?band:wood,K.lacquer,6)
   for(let v of [.24,.5,.76]){
     const p=shell(u,v).add(V(0,.014,0))
     g.tube(row(8,t=>p.clone().add(V(0,.012*cos(t*tau),.018*sin(t*tau))),),.004,band,K.lacquer,5)
   }
 }
 // Carved gunwale rails and stern transom give the boat a readable timber
 // edge in the close boat camera while keeping the original silhouette.
 for(let side of [-1,1]){
   g.tube(row(24,u=>V(-1.11+2.22*u,.322,side*(.286+.031*sin(pi*u)))),.018,band,K.lacquer,7)
   g.tube(row(24,u=>V(-1.04+2.08*u,.267,side*(.214+.022*sin(pi*u)))),.011,deep,K.lacquer,6)
 }
 g.box(V(-1.12,.284,0),V(.062,.214,.67),deep,K.lacquer)
 g.box(V(1.12,.295,0),V(.062,.235,.62),wood,K.lacquer)
 for(let side of [-1,1]){
   for(let x of [-.72,-.24,.24,.72]){
     const p=V(x,.31,side*.29)
     g.line(p.clone().add(V(0,-.012,-side*.026)),p.clone().add(V(0,.08,-side*.026)),.008,band,K.lacquer,5)
   }
 }
 // A small stern lantern bracket and rope cleats complete the working-boat
 // construction without adding another interactive object.
 g.beam(V(1.09,.36,-.28),V(1.09,.73,-.28),.017,.036,deep,K.lacquer)
 g.beam(V(1.09,.69,-.28),V(1.27,.69,-.28),.014,.032,band,K.lacquer)
 for(let side of [-1,1]){
   g.ell(V(-.98,.34,side*.32),V(.046,.025,.028),gold,K.gold,8,5)
   g.ell(V(.98,.35,side*.32),V(.046,.025,.028),gold,K.gold,8,5)
 }
 for(let s of [-1,1]){
   const pt=V(.91*s,.193,.132)
   g.line(pt,pt.clone().addScaledVector(up,.665),.018,black,K.lacquer)
   g.box(V(s*.936,.824,.132),V(.369,.027,.035),wood,K.lacquer)
   lantern(g,V(s*1.048,.613,.132),.745)
 }
 // Pole and paddle rotate about the gunwale.
 oar.line(V(-.239,.162,-.186),V(.542,-.157,.618),.022,wood,K.lacquer)
 oar.patch(5,8,(u,v)=>V(.507+.264*v-(u-.5)*.217*sin(pi*v),-.134-.123*v,.582+.272*v+(u-.5)*.217*sin(pi*v)),band,K.lacquer)
 return {boat:add(g,'乌篷船'),paddle:add(oar,'船桨')}
}

export function fruitShape(){
 const g=new Batch()
 // Four soft lobes, bronze calyx leaves and a woody broken stalk.
 g.patch(22,16,(u,v)=>{
    const h=pi*v,a=u*tau,r=Math.pow(Math.max(0,sin(h)),.798)*(1+.049*sin(4*a))
    return polar(a,r,.884*cos(h)-.147*Math.exp(-v*v*111)+.074*Math.exp(-((1-v)**2)*186))
 },(u,v)=>mix(rgb(0xcf270d),rgb(0xff8022),.32+.4*v+.17*sin(4*tau*u)),K.fruit,false,(n,p)=>V(p.x,p.y*1.44,p.z).normalize())
 times(4,i=>{
    g.patch(4,5,(u,v)=>{
      const w=(u-.5)*.563*sin(pi*v)**.801
      return polar(i*pi*.5+.4,.617*v,.794+.154*sin(pi*v)-.136*v+.04*w).add(polar(i*pi*.5+1.97,w))
    },i%2?rgb(0x65702a):rgb(0x79832d),K.lacquer,true)
 })
 g.line(V(0,.742,0),V(.086,1.113,0),.087,rgb(0x423323),K.lacquer,7,.061,true)
 return g
}

function lightShape(){
 const g=new Batch()
 for(let k=0;k<2;k++){
   times(9,i=>{
      let a=i*tau/9+k*.47
      g.patch(4,7,(u,v)=>{
       const r=(u-.5)*.83*Math.pow(Math.max(0,sin(v*pi)),.717)
       return polar(a,(1.28-.403*k)*v+.264*sin(pi*v),-.051+(.565+.4*k)*v+.716*r*r).add(polar(a+pi/2,r))
      },(u,v)=>mix(rgb(0xe32e22),rgb(0xffbd64),v),K.glow,false,(n)=>n.y<0?n.negate():n)
   })
 }
 g.ell(V(),V(.923,.183,.923),black,K.lacquer)
 g.ell(V(0,.261,0),V(.356,.212,.356),rgb(0xffbe4e),K.wick)
 g.ell(V(0,.686,0),V(.186,.456,.186),rgb(0xffda69),K.wick)
 return g
}
function snowmanShape(){
 const g=new Batch(),ice=rgb(0xe4f1fc),coal=rgb(0x221d1a),scarlet=rgb(0xca2c1c),umber=rgb(0x493024)
 const r=randFactory(374)
 g.ell(V(),V(.334,.325,.314),ice,K.snow,25,19)
 g.ell(V(0,.439,.016),.243,ice,K.snow,27,22)
 // Quilted red cap, pompom and scarf with two gold thread stripes.
 g.ell(V(.031,.634,-.004),V(.241,.156,.242),scarlet,K.red,26,14)
 g.ell(V(.101,.796,0),.072,ice,K.snow,14,10)
 g.tube(row(36,t=>polar(t*tau,.216,.571-.025*sin(t*tau))),.045,scarlet,K.red,9)
 for(let h of [.574,.603])g.tube(row(36,t=>polar(t*tau,.259,h-.025*sin(t*tau))),.005,gold,K.gold,5)
 g.tube(row(36,t=>polar(t*tau,.206,.254-.031*sin(t*tau))),.058,scarlet,K.red,11)
 g.curve([V(.063,.245,.196),V(.132,.192,.205),V(.138,.092,.297),V(.119,-.04,.314)],[.053,.055,.047,.047],scarlet,K.red,8,13)
 for(let h of [.039,.012])g.line(V(.089,h,.338),V(.165,h,.325),.007,gold,K.gold,6)
 times(7,i=>g.line(V(.08+i*.012,-.034,.322),V(.071+i*.014,-.088,.34),.004,scarlet,K.red,4))
 for(let s of [-1,1]){
    const pt=V(s*.091,.462,.241)
    g.ell(pt,V(.024,.031,.016),coal,K.lacquer)
    g.ell(pt.clone().add(V(-.006,.009,.015)),.006,ice,K.snow,5,4)
    g.ell(V(s*.147,.391,.204),V(.041,.022,.019),rgb(0xe08881),K.red,9,5)
    const twig=V(s*.44,.156,.044)
    g.curve([V(s*.203,.04,.005),V(s*.351,.047,.031),twig,V(s*.578,.211,.093)],[.026,.021,.016,.009],umber,K.twig,7,7)
    g.line(twig,V(s*.487,.277,.048),.013,umber,K.twig,6,.004)
 }
 g.line(V(0,.417,.247),V(.024,.398,.386),.031,rgb(0xef6518),K.lacquer,12,.004,true)
 times(7,i=>{
    let f=(i-3)/3
    g.ell(V(.086*f,.342+.026*f*f,.235-.009*f*f),.0098,coal,K.lacquer,6,4)
 })
 for(let y of [-.126,.011,.126])g.ell(V(-.02,y,Math.sqrt(.317*.317-y*y)),.024,coal,K.lacquer)
 times(49,i=>{
    let a=r(-1.1,1.185),q=polar(r(0,tau),.31*cos(a),.319*sin(a))
    g.ell(q,r(.009,.022),ice,K.snow,5,3)
 })
 return g
}
export function prototypes(material){
 const stone=new Batch(),snow=new Batch()
 const r=randFactory(811)
 stone.ell(V(),V(1,.875,.956),rgb(0x807a69),K.stone,13,9)
 snow.ell(V(),1,rgb(0xd9edf5),K.snow,21,17)
 times(36,i=>{
   let h=r(-.91,.91)
   snow.ell(polar(r(0,tau),Math.sqrt(1-h*h),h).multiplyScalar(.904),r(.081,.133),rgb(0xdcecfa),K.snow,5,4)
 })
 return {man:snowmanShape().mesh(material,'雪人'),fruit:fruitShape().mesh(material,'落柿'),pebble:stone.mesh(material,'卵石'),snow:snow.mesh(material,'雪球'),light:lightShape().mesh(material,'河灯')}
}
