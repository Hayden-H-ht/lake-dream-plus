import {V,rgb,up,mul,mix,pi,tau,sin,cos,lerp} from './math.js'
import {Batch,K} from './geo.js'
import {bar,row,tileRoof,fret,diamonds} from './joinery.js'
import {ivory,deep,dark,wood,gold,slate,ink,stoneC,black,lantern,pole,lathe} from './finishes.js'
import {plaque} from './plaques.js'

const honey=rgb(0xffdb9f),hazel=rgb(0x9a5933)
function screen(g,center,w,h,s,sliding=false){
 const p=(x,y,z=0)=>center.clone().add(V(s*x,y,s*z))
 const beam=(x,y,a,b,d=.027,c=dark,z=0)=>g.box(p(x,y,z),V(a,b,d),c,K.lacquer)
 const hw=w/2,hh=h/2
 g.box(p(0,0,-.013),V(w-.024,h-.024,.012),honey,K.paper)
 for(let side of [-1,1]){
   beam(side*(hw-.014),0,.028,h,.052,wood)
   beam(0,side*(hh-.019),w,.038,.052,wood)
   beam(0,side*(hh-.109),w-.043,.016,.036,dark)
   beam(side*(hw-.032),0,.007,h-.062,.019,hazel,.013)
   for(let i=-2;i<=2;i++)beam(i*(w-.052)/6,side*(hh-.072),.011,.076,.021,wood)
 }
 if(sliding){
   for(let i=-2;i<=2;i++)beam(i*(w-.051)/6,0,.011,h-.22,.026,wood)
   for(const side of [-1,1]){
     beam(0,side*(hh-.174),w-.051,.011,.026,wood)
     beam(0,side*(hh-.198),w-.051,.006,.024,hazel)
   }
 }else{
   diamonds(g,p,w-.046,h-.217,3,4,wood,.012,.026)
   for(let x of [-1,1])beam(x*(hw-.061),0,.009,h-.217,.019,wood,.006)
 }
}
function moonWindow(g,at,s){
 const p=(y,z,x=0)=>at(s*(1.523+x),.823+y,z)
 const ring=(a,r,d)=>p(r*sin(a),r*cos(a),d)
 const rim=rgb(0x616262)
 g.line(p(0,0,-.016),p(0,0,.002),.377,honey,K.paper,48,.377,true)
 for(const [r,d,w,c] of [[.4,-.004,.033,rim],[.374,.01,.016,ivory],[.355,.014,.011,wood],[.147,.016,.012,dark]]){
   g.tube(row(48,t=>ring(t*tau,r,d)),w,c,c===wood||c===dark?K.lacquer:K.stone,7)
 }
 for(let i=0;i<8;i++){
   const a=i*pi/4
   for(let sign of [-1,1]){
     const pts=row(8,t=>ring(a+sign*pi/8*(1-t)**1.72,.147+t*.204,.018))
     g.tube(pts,.012,wood,K.lacquer,6)
   }
   g.line(ring(a,.258,.014),ring(a+pi/4,.258,.014),.008,wood,K.lacquer,5)
 }
}
function roofOfTea(g,at,s){
 const tiled=(u,v,offset=0)=>{
   const a=2*u-1
   return at(a*(1.854+.116*v),1.577+.786*(1-v)**1.77+.028*v**7+(.051+.115*v*v)*a**8+offset,s*1.554*v)
 }
 tileRoof(g,tiled,44,12,slate,1.13)
 g.patch(40,16,(u,v)=>tiled(u,v,-.052),dark,K.lacquer,s<0)
 for(let j=0;j<32;j++){
   const p=v=>tiled((j+.5)/32,v,-.074)
   for(let k=0;k<5;k++)bar(g,p(.07+k*.183),p(.253+k*.183),.042,.041,wood,K.timber)
 }
 for(let [h,r,c] of [[-.021,.026,ink],[-.055,.024,dark],[-.082,.012,hazel]])
    g.tube(row(48,u=>tiled(u,1,h)),r,c,c===ink?K.roof:K.lacquer,8)
 // Verge tiles and projecting gable purlins follow the same roof curve.
 for(let e of [0,1]){
   const path=row(29,v=>tiled(e,v,.019))
   path.push(tiled(e,1,.087).add(V(e?.052:-.052,0,s*.052)))
   g.tube(path,path.map((_,i)=>i===30?.014:.05),ink,K.roof,10,true)
   g.tube(path.map(p=>p.clone().addScaledVector(up,.042)),.012,slate,K.roof,7)
   g.tube(row(29,v=>tiled(e,v,-.052)),.031,dark,K.lacquer,7)
   for(let f of [.18,.4,.69,.87]){
     const tip=tiled(e,f,-.117)
     g.line(tip.clone().setX(at((2*e-1)*1.415,0,0).x),tip,.051,wood,K.lacquer,12,.051,true)
     g.line(tip,tip.clone().add(V((2*e-1)*.007,0,0)),.036,hazel,K.lacquer,10,.036,true)
   }
 }
}
export function teaHouse(add,tea){
 const wall=new Batch(),roof=new Batch(),silk=new Batch(),teaSet=new Batch()
 const at=(x,y,z)=>V(x,y,z).add(tea)
 const rail=(y,z,len,h,d,col)=>bar(wall,at(-len/2,y,z),at(len/2,y,z),h,d,col,K.timber)
 for(const s of [-1,1]){
   for(let x of [-1.48,-.519,.519,1.48]){
     let p=at(x,0,s)
     pole(wall,p,0,.064,.089,stoneC,K.stone)
     pole(wall,p,.064,.143,.086,ivory,K.stone,.064,14)
     pole(wall,p,.143,1.526,.059,deep,K.lacquer,.053,16)
     pole(wall,p,.143,.191,.063,dark)
     bar(wall,at(x,1.446,s*.848),at(x,1.446,s*1.384),.088,.085,wood,K.timber)
     bar(wall,at(x,1.214,s*1.017),at(x,1.435,s*1.324),.052,.058,wood,K.timber)
     wall.box(at(x,1.456,s*1.323),V(.131,.089,.118),dark,K.lacquer)
   }
   for(let x of [-1.018,1.018]){
     wall.box(at(x,.232,s*.983),V(.914,.464,.091),ivory,K.lime)
     wall.box(at(x,.067,s*.989),V(.928,.134,.126),stoneC,K.stone)
     wall.box(at(x,.435,s*.993),V(.939,.063,.189),dark,K.lacquer)
     wall.box(at(x,.481,s*.993),V(.911,.032,.142),wood,K.lacquer)
     wall.box(at(x,1.291,s*.982),V(.942,.089,.144),wood,K.lacquer)
     for(let dx of [-.217,.217])screen(wall,at(x+dx,.878,s*1.033),.434,.796,s)
     wall.box(at(x,.877,s*1.045),V(.037,.81,.05),dark,K.lacquer)
   }
   for(const [y,z,len,h,d,c] of [[.035,1.03,3.176,.065,.123,dark],[1.323,1.032,3.17,.073,.137,deep],
     [1.384,1.067,3.19,.034,.152,hazel],[1.443,1.117,3.241,.09,.129,dark],[1.469,1.318,3.598,.092,.114,wood],
     [1.521,1.318,3.72,.024,.127,hazel]])rail(y,s*z,len,h,d,c)
   wall.box(at(s*1.463,.732,0),V(.105,1.464,1.962),ivory,K.lime)
   wall.box(at(s*1.463,.108,0),V(.154,.216,1.962),stoneC,K.stone)
   for(let z of [-1,1]){
     const y=v=>1.566+.786*(1-v/1.554)**1.77
     wall.patch(20,1,(v,h)=>at(s*1.515,lerp(1.459,y(v),h),v*z),ivory,K.lime,s*z>0)
     wall.tube(row(19,v=>at(s*1.528,y(v)-.073,z*v)),.026,wood,K.lacquer,6)
   }
   bar(wall,at(1.529*s,1.461,-1.114),at(1.529*s,1.461,1.114),.064,.054,wood,K.timber)
   moonWindow(wall,at,s)
   roofOfTea(roof,at,s)
   const posts=[-1.64,-.557,.557,1.64]
   for(let x of posts){
     if(Math.abs(x)<1)continue
     const b=at(x,0,s*1.315)
     pole(wall,b,0,.128,.077,stoneC,K.stone,.062,12)
     pole(wall,b,.128,1.481,.047,wood,K.lacquer,.043,14)
     pole(wall,b,1.354,1.435,.055,dark)
     bar(wall,at(x,1.474,s*1.437),at(x,1.474,s*.964),.072,.069,dark,K.timber)
   }
   for(let i=1;i<posts.length;i++){
     const a=posts[i-1],b=posts[i]
     fret(wall,(u,h)=>at(lerp(a,b,u),1.431+h,s*1.321),b-a,i===2?.118:.189,dark,wood)
   }
   for(let x of [-1.388,1.388]){
     lantern(silk,at(x,1.123,s*1.394),1.185)
     wall.box(at(x,1.466,s*1.38),V(.054,.052,.217),dark,K.lacquer)
   }
 }
 // Low, straight ridge with tiled pedestal and a pair of curled end tiles.
 for(let [d,r,c] of [[-.037,.083,ink],[.037,.044,slate],[.093,.034,ink]]){
   roof.tube(row(48,t=>at((2*t-1)*1.889,2.404+.054*(2*t-1)**8+d,0)),r,c,K.roof,10,true)
 }
 for(let s of [-1,1]){
   roof.curve([at(s*1.717,2.475,0),at(s*1.868,2.519,0),at(s*1.908,2.639,0),at(s*1.81,2.659,0),at(s*1.811,2.588,0)],[.063,.064,.036,.032,.016],ink,K.roof,10,18)
 }
 for(let dx of [-.224,.224])screen(wall,at(dx,.862,-1.028),.45,.827,-1)
 wall.box(at(0,.229,-1.021),V(.933,.446,.08),wood,K.lacquer)
 wall.box(at(0,.442,-1.034),V(.932,.048,.125),dark,K.lacquer)
 // Guide channels allow both panels to slide across the fixed windows.
 for(const h of [.058,1.305])rail(h,1.139,1.923,.032,.087,dark)
 plaque(wall,at(0,1.34,1.372),V(0,0,1),'云汀茶舍',.763,.191)
 // Interior tea table, stools, individual cups and a porcelain pot with arched handle.
 const walnut=rgb(0x732e19),china=rgb(0xe7eaef),blue=rgb(0x48718b)
 teaSet.box(at(0,.363,.618),V(.814,.067,.484),walnut,K.lacquer)
 for(let side of [-1,1]){
   for(let d of [-1,1])teaSet.box(at(.334*side,.188,.618+.169*d),V(.048,.343,.048),deep,K.lacquer)
   pole(teaSet,at(.632*side,0,.598),.045,.288,.111,wood)
   pole(teaSet,at(.632*side,0,.598),.288,.339,.159,walnut)
   lathe(teaSet,at(.242*side,.393,.714),[[.023,0],[.034,.01],[.049,.062],[.04,.062],[.027,.017],[0,.016]],china,K.lacquer,14)
   pole(teaSet,at(.242*side,.438,.714),0,.003,.038,walnut)
 }
 teaSet.ell(at(0,.478,.614),V(.096,.077,.083),china,K.lacquer)
 teaSet.ell(at(0,.552,.614),V(.066,.021,.053),blue,K.lacquer)
 teaSet.ell(at(0,.573,.614),.016,china,K.lacquer)
 teaSet.curve([at(.058,.477,.614),at(.127,.509,.614),at(.151,.547,.614)],[.036,.027,.014],china,K.lacquer)
 teaSet.curve([at(-.039,.524,.614),at(-.124,.529,.614),at(-.145,.489,.614),at(-.065,.46,.614)],[.016,.012,.014,.012],blue,K.lacquer)

 // Bamboo tea mat, saucers and a dark tea surface are visible between doors.
 for(let j=0;j<19;j++)teaSet.box(at(-.306+j*.034,.4,.63),V(.032,.008,.322),j%2?hazel:wood,K.lacquer)
 for(let side of [-1,1]){
   pole(teaSet,at(.242*side,.402,.714),0,.011,.065,blue)
   pole(teaSet,at(.242*side,.441,.714),0,.003,.038,walnut)
   teaSet.box(at(0,.304,.618+.185*side),V(.681,.065,.033),dark,K.lacquer)
 }
 add(wall,'临水茶舍');add(roof,'黛瓦');add(silk,'茶灯');add(teaSet,'茶席')
 const doors=[]
 for(let s of [-1,1]){
    const g=new Batch(),x=s*.232
    screen(g,at(x,.817,1.143),.462,.94,1,true)
    g.box(at(x,.217,1.143),V(.461,.286,.053),wood,K.lacquer)
    g.box(at(x,.216,1.174),V(.387,.199,.016),dark,K.lacquer)
    g.box(at(x,.216,1.185),V(.344,.162,.013),wood,K.lacquer)
    for(let i of [-1,1])g.box(at(x+i*.197,.22,1.172),V(.017,.233,.024),hazel,K.lacquer)
    g.box(at(s*.047,.624,1.178),V(.036,.172,.02),dark,K.lacquer)
    for(let h of [.564,.681])g.ell(at(s*.047,h,1.197),V(.016,.016,.013),gold,K.brass,9,6)
    g.curve([at(s*.047,.564,1.191),at(s*.047,.591,1.228),at(s*.047,.656,1.228),at(s*.047,.681,1.191)],[.011,.008,.008,.011],gold,K.brass,8,10)
    doors.push(add(g,'槅扇'))
 }
 return doors
}
