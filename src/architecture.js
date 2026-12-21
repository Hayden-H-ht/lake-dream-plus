// Coordinates are shared with the physics world, camera paths and ray tests.
import {V,rgb,up,mul,mix,pi,tau,sin,cos,polar,lerp,randFactory,times,abs} from './math.js'
import {Batch,K} from './geo.js'
import {bar,row,tileRoof,eaveBell,corbel,fret,diamonds,meander} from './joinery.js'
import {ivory,red,deep,dark,wood,gold,slate,ink,jade,stoneC,bark,black,lantern,pole,lathe} from './finishes.js'
import {plaque} from './plaques.js'
import {stone} from './land.js'
import {teaHouse} from './tea.js'
import {archBridge,jetty,spanA,spanB,bridgeZ,walkway,archTop} from './waterside.js'
export {spanA,spanB,bridgeZ,walkway,archTop}
export {lantern} from './finishes.js'
export const tower=V(-9.54,.58,-.94), tea=V(9.47,.62,-.87)
export const bellPin=tower.clone().add(V(0,1.135,.09))

function towerIsland(add,rand){
 const g=new Batch(),rock=new Batch()
 const center=tower.clone().setY(0)
 const shape=(a,r,h)=>center.clone().add(V(cos(a)*r*1.91,h,sin(a)*r*1.87))
 g.patch(94,11,(u,v)=>{
    let a=tau*u
    let r=(1-v)*(.993+.067*cos(a*3)+.05*sin(a*7)+.049*cos(15*a))
    return shape(a,r,.433-.712*r**6+.039*cos(18*a)*r)
 },(u,v)=>mix(rgb(0x575633),rgb(0x878347),.63+.21*cos(u*31)),K.soil)
 for(let i=0;i<54;i++){
    let a=i*2.4,r=rand(.835,1.079),p=shape(a,r,.059)
    let s=rand(.133,.469),high=rand(.133,.451)
    if(p.x>tower.x+1&&abs(p.z-bridgeZ)<.62)high*=.59
    stone(rock,p.x,p.y,p.z,s*1.12,high,s*.926,a+.29,rand(-.37,.17))
 }
 for(let i=0;i<5;i++){
   const p=shape(pi*1.071+i*.157,.701,.131)
   stone(rock,p.x,p.y,p.z,rand(.39,.54),rand(.5,.8),.53)
 }
 // A second spur of rocks and reeds shelters the back of the tea house.
 for(let i=0;i<32;i++){
   let a=rand(-2.78,1.25),r=rand(.8,1.21),s=rand(.21,.518)
   let p=tea.clone().add(V(1.95*r*cos(a),-.492,r*1.56*sin(a)))
   stone(rock,p.x,p.y,p.z,s*1.13,rand(.18,.52)+Math.max(0,-sin(a))*.23,s,a)
 }
 add(g,'钟屿');add(rock,'溪石')
}

function pagoda(add){
 const g=new Batch(),trim=new Batch(),silk=new Batch()
 const turn=pi/8,step=tau/8
 const pt=(i,r,h)=>tower.clone().add(polar(turn+i*step,r,h))
 const along=(i,u,r,h)=>pt(i,r,h).lerp(pt(i+1,r,h),u)
 for(const [h1,h2,r,r2,c] of [[-.357,-.171,1.182,1.175,stoneC],[-.171,-.142,1.22,1.2,ivory],[-.142,-.059,1.139,1.143,stoneC],[-.059,0,1.181,1.193,ivory]]){
    times(8,i=>g.patch(1,1,(u,v)=>along(i,u,lerp(r,r2,v),lerp(h1,h2,v)),c,K.stone,true))
 }
 times(8,i=>g.patch(1,1,(u,v)=>along(i,u,1.192*(1-v),0),stoneC,K.stone))
 const levels=[[0,.792,1.188,1.41],[1.376,.67,.907,1.226],[2.48,.553,.806,1.067]]
 for(let [floor,[h,r,postH,eave]] of levels.entries()){
   const y=h+postH,final=floor===2
   for(let i=0;i<8;i++){
     const cross=(height,w=r)=>pt(i,w,h+height)
     const poleAt=(a,b,w,c,k=K.lacquer)=>pole(g,pt(i,r,h),a,b,w,c,k,w,10)
     poleAt(0,.086,.081,stoneC,K.stone)
     poleAt(.086,postH,.049,red)
     for(let [height,w,c] of [[.103,.053,deep],[.14,.053,gold],[postH-.157,.055,gold],[postH-.098,.069,deep]]){
        poleAt(height,height+.024,w,c,c===gold?K.gold:K.lacquer)
     }
     const beam=(a,b,r,ht,w,d,c,k=K.lacquer)=>g.beam(along(i,a,r,h+ht),along(i,b,r,h+ht),w,d,c,k)
     if(floor!==0){
       beam(0,1,r*.992,.294,.64,.068,ivory,K.stone)
       beam(.132,.868,r+.053,.402,.397,.055,rgb(0xf6c07d),K.paper)
       for(let j=0;j<6;j++){
         let u=lerp(.134,.866,j/5)
         g.line(along(i,u,r+.092,h+.207),along(i,u,r+.092,h+.603),.0105,deep,K.red,5)
       }
       for(let b of [.204,.27,.54,.603])beam(.11,.89,r+.092,b,.025,.023,deep)
       beam(0,1,r+.147,.002,.074,.34,deep)
       beam(0,1,r+.28,.047,.036,.054,gold,K.gold)
       beam(0,1,r+.294,.199,.033,.038,red)
       for(let j=0;j<5;j++){
         let u=j/5
         g.line(along(i,u,r+.298,h+.047),along(i,u,r+.298,h+(j?.2:.244)),j?.011:.023,red,K.lacquer,6)
       }
       g.ell(cross(.246,r+.298),.025,gold,K.gold,6,4)
     }else if(![0,1,2,7].includes(i)){
        for(let h1 of [.143,.34])beam(0,1,r,h1,.056,.077,red)
        times(6,j=>pole(g,along(i,j/6,r,h),.15,.34,.017,deep))
     }
     beam(0,1,r,postH-.112,.071,.113,deep)
     beam(0,1,r,postH-.062,.045,.123,jade)
     beam(0,1,r,postH-.033,.021,.134,gold,K.gold)
     // Stepped bracket clusters and painted transverse lintels.
     for(let j=0;j<3;j++){
       let height=postH-.147+j*.048
       g.beam(cross(height,r-.08),cross(height,r+.134+j*.089),.049,.077,j===1?jade:red,K.lacquer)
       g.box(cross(height+.02,r+.079*(j+1)),V(.078,.053,.124+j*.06),j===0?deep:red,K.lacquer,turn+i*step)
     }
     const roof=(u,v,drop=0)=>{
       let a=2*u-1
       let rise=(final?.79:.49)*(1-v)**2.13+.043*v**7+(.071*a*a+.143*a**6)*v**1.86
       return along(i,u,lerp(final?.033:r*.69,eave,v)+.049*v**4*a*a,y+rise+drop)
     }
     let tiles=final?12:15
     g.patch(tiles*4,13,(u,v)=>roof(u,v,.016*(.51+.49*cos(tau*tiles*u))**2*v), (u,v)=>mul(slate,(.78+.22*v)*(.89+.11*cos(tau*tiles*u))),K.roof)
     g.patch(9,6,(u,v)=>roof(u,v,-.061),dark,K.lacquer,true)
     for(let j=0;j<=tiles;j++){
       g.ell(roof(j/tiles,1,-.009),.026,ink,K.roof,6,4)
       if(!(j%2))g.tube(row(7,v=>roof(j/tiles,.4+.588*v,-.076)),.016,red,K.lacquer,5)
     }
     for(let [d,s,c] of [[-.021,.027,ink],[-.055,.014,jade],[-.074,.01,gold]])g.tube(row(25,u=>roof(u,1,d)),s,c,c===gold?K.gold:K.roof,6)
     const crest=row(16,v=>roof(0,v,.024))
     let peak=crest[16]
     crest.push(peak.clone().add(polar(turn+step*i,.079,.085)),peak.clone().add(polar(turn+step*i,.12,.169)))
     trim.tube(crest,crest.map((q,j)=>j===18?.007:.042),ink,K.roof,8)
     trim.tube(crest.map(q=>q.clone().addScaledVector(up,.044)),.008,gold,K.gold,5)
     const end=roof(0,.977,-.095)
     if(!floor&&[0,3,4,7].includes(i)){
        lantern(silk,end.clone().addScaledVector(up,-.282),1.076)
     }else{
        pole(trim,end,-.163,0,.006,deep)
        pole(trim,end,-.195,-.143,.04,gold,K.brass,.019)
        pole(trim,end,-.258,-.195,.007,red)
     }
   }
 }
 const fin=tower.clone().addScaledVector(up,4.011)
 lathe(trim,fin,[[.14,0],[.158,.051],[.113,.127],[.079,.156],[.031,.533],[0,.734]],gold,K.brass)
 for(let j=0;j<6;j++){
   const w=.147-.013*j
   trim.ell(fin.clone().addScaledVector(up,.163+j*.065),V(w,.029,w),gold,K.gold,16,5)
 }
 trim.ell(fin.clone().addScaledVector(up,.575),.06,gold,K.gold)
 add(g,'栖霞塔');add(trim,'飞檐');add(silk,'塔灯')
 const bell=new Batch()
 lathe(bell,V(),[[.027,-.013],[.083,-.042],[.094,-.097],[.153,-.133],[.184,-.202],[.201,-.48],[.254,-.61],[.258,-.647],[.221,-.65],[.182,-.519],[.138,-.247],[.01,-.15]],rgb(0x986426),K.brass,40)
 for(let [y,r] of [[-.16,.182],[-.221,.193],[-.349,.205],[-.485,.214],[-.589,.254]]){
    bell.tube(row(32,u=>polar(u*tau,r,y)),.012,gold,K.gold,6)
 }
 times(18,i=>{
   for(let j=0;j<2;j++)bell.ell(polar(i*tau/18,.195+.011*j,-.278-.142*j),.016,gold,K.gold,6,4)
 })
 pole(bell,V(),-.729,-.534,.013,deep)
 bell.ell(V(0,-.689,0),.053,bark,K.lacquer)
 const chime=add(bell,'山钟')
 chime.position.copy(bellPin)
 return chime
}

// A separate joinery pass keeps the large silhouettes readable while adding
// the small, structurally placed members that are visible in close views.
function architecturalDetails(add){
 const timber=new Batch(),roofwork=new Batch(),stonework=new Batch()
 const bracket=(p,axis,scale=1)=>{
   const a=axis.clone().normalize(),side=V(-a.z,0,a.x)
   bar(timber,p.clone().addScaledVector(up,.012*scale),p.clone().addScaledVector(up,.012*scale).addScaledVector(a,.18*scale),.035*scale,.066*scale,deep,K.timber)
   bar(timber,p.clone().addScaledVector(a,-.13*scale).addScaledVector(up,.032*scale),p.clone().addScaledVector(a,.19*scale).addScaledVector(up,.032*scale),.024*scale,.052*scale,red,K.timber)
   bar(timber,p.clone().addScaledVector(side,-.12*scale).addScaledVector(up,.069*scale),p.clone().addScaledVector(side,.12*scale).addScaledVector(up,.069*scale),.017*scale,.042*scale,gold,K.brass)
   timber.box(p.clone().addScaledVector(up,.106*scale),V(.074*scale,.029*scale,.108*scale),jade,K.lacquer,Math.atan2(a.z,a.x))
 }
 const step=tau/8
 for(const [h,r,post] of [[.792,1.188,1.41],[1.376,.907,1.226],[2.48,.806,1.067]])for(let i=0;i<8;i++){
   const a=pi/8+i*step,p=tower.clone().add(polar(a,r-.02,h+post-.155))
   bracket(p,polar(a),.9-.12*(h>2))
   const e=p.clone().addScaledVector(p.clone().sub(tower).setY(0).normalize(),.17)
   roofwork.beam(p.clone().addScaledVector(up,.12),e.clone().addScaledVector(up,.12),.021,.082,ink,K.roof)
   eaveBell(timber,e.clone().addScaledVector(up,.015),.72)
 }
 for(let s of [-1,1]){
   for(let x of [-1.48,-.519,.519,1.48]){
     const p=tea.clone().add(V(x,1.52,s*1.05))
     bracket(p,V(1,0,0),.68)
     roofwork.beam(p.clone().add(V(-.32,.055,0)),p.clone().add(V(.32,.055,0)),.021,.054,wood,K.timber)
   }
   roofwork.tube(row(42,u=>tea.clone().add(V(-1.86+3.72*u,1.487,s*1.56))),.035,ink,K.roof,8)
   for(let x of [-1.73,1.73]){
     const top=tea.clone().add(V(x,1.487,s*1.56)),bottom=tea.clone().add(V(x,.74,s*1.56))
     roofwork.tube([top,top.clone().add(V(0,-.14,0)),bottom],.015,gold,K.brass,7)
   }
 }
 for(let t of [.16,.34,.5,.66,.84]){
   const x=lerp(spanA,spanB,t),y=archTop(t)-.13,p=V(x,y,bridgeZ-.531)
   stonework.tube(row(20,u=>p.clone().add(polar(tau*u,.065,.0))),.009,stoneC,K.stone,6)
   stonework.ell(p.clone().addScaledVector(up,.006),V(.018,.018,.018),gold,K.gold,6,4)
 }
 for(let s of [-1,1])for(let i=0;i<7;i++){
   const p=tea.clone().add(V(s*1.838,.05,-1.45+i*.568))
   timber.beam(p.clone().add(V(0,.01,0)),p.clone().add(V(-s*.23,.34,.17)),.026,.056,deep,K.timber)
 }
 add(timber,'木构斗拱细部');add(roofwork,'檐沟与椽头');add(stonework,'桥石雕饰')
}
export function architecture(add){
  const rand=randFactory(96301)
  towerIsland(add,rand)
  archBridge(add,rand)
  const bell=pagoda(add)
  jetty(add,tea,rand)
  const doors=teaHouse(add,tea)
  architecturalDetails(add)
  return {bell,doors}
}
