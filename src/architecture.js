// New lake shores. All dimensions are in the same metre scale as the old garden.
import {V,T,rgb,up,mul,mix,pi,tau,sin,cos,polar,lerp,smooth,randFactory,times,clamp,abs} from './math.js'
import {Batch,K} from './geo.js'
import {stone} from './land.js'

export const tower=V(-9.54,.58,-.94), tea=V(9.47,.62,-.87)
export const spanA=-8.38,spanB=-5.31,bridgeZ=-.43
export const walkway=[[5.42,-.86],[6.76,-.86],[7.31,1.16],[9.45,1.16]]
export const bellPin=tower.clone().add(V(0,1.135,.09))
const ivory=rgb(0xe9dfc8), red=rgb(0xb44727), deep=rgb(0x64261c),dark=rgb(0x48251c),
  wood=rgb(0x86452c),gold=rgb(0xd99842), slate=rgb(0x596271),ink=rgb(0x283342),
  jade=rgb(0x317671),stoneC=rgb(0xbdb7a4),bark=rgb(0x493329),black=rgb(0x321d19)
const rand=randFactory(96301)
const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
function pole(g,p,h1,h2,r,c,k=K.lacquer,r2=r,n=10){
  g.line(p.clone().addScaledVector(up,h1),p.clone().addScaledVector(up,h2),r,c,k,n,r2,true)
}
function lathe(g,p,points,col,k=K.brass,n=24) {
 for(let j=1;j<points.length;j++){
   let [r,h]=points[j-1],[r2,h2]=points[j]
   const c=Array.isArray(col[0])?col[(j-1)%col.length]:col
   g.patch(n,1,(u,v)=>p.clone().add(polar(tau*u,lerp(r,r2,v),lerp(h,h2,v))),c,k,true)
 }
}
// Ribbed red silk lantern, brass caps, tassel and hanging cord.
export function lantern(g,p,s=1,kind=K.glow){
 const cord=rgb(0xa22a19)
 pole(g,p,.092*s,.287*s,.005*s,deep)
 g.patch(32,12,(u,v)=>{
   const a=pi*v
   let radius=.089*s*Math.pow(Math.max(0,sin(a)),.665)*(1+.042*cos(16*tau*u))
   return p.clone().add(polar(tau*u,radius,.122*s*cos(a)))
 },(u,v)=>mul(rgb(0xff4a1f),.924+.095*cos(16*tau*u)+.026*sin(38*pi*v)),kind)
 for(let d of [-1,1]){
   pole(g,p,(d*.116-.012)*s,(d*.116+.012)*s,.048*s,dark,K.lacquer,.048*s,12)
   pole(g,p,(d*.101-.005)*s,(d*.101+.005)*s,.053*s,gold,K.gold,.053*s,12)
 }
 pole(g,p,-.153*s,-.128*s,.01*s,gold,K.gold)
 pole(g,p,-.244*s,-.148*s,.018*s,cord,K.red,.008*s,8)
 pole(g,p,-.169*s,-.165*s,.013*s,gold,K.gold)
}

function towerIsland(add){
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

export const archTop=t=>.545+.588*(1-(t*2-1)**2)
function archBridge(add){
 const base=new Batch(),rim=new Batch()
 const arch=t=>-.148+.981*Math.sqrt(Math.max(.0,1-(2*t-1)**2))
 const point=(t,y,z)=>V(lerp(spanA,spanB,t),y,bridgeZ+z)
 const col=rgb(0x938e81)
 // Through arch. Individual voussoirs are wedge-shaped and have recessed joints.
 for(let j=0;j<27;j++){
   let lo=j/27,hi=(j+1)/27,shade=mul(stoneC,rand(.815,1.055))
   const top=(u,v)=>{let t=lerp(lo,hi,u);return point(t,archTop(t)-.063,v)}
   base.patch(3,1,(u,v)=>top(u,v-.5),shade,K.stone,true)
   base.patch(3,1,(u,v)=>{let t=lerp(lo,hi,u);return point(t,arch(t),v-.5)},mul(col,.763),K.stone)
   for(let s of [-1,1]){
     const prof=(u,v)=>{
       const t=lerp(lo,hi,u)
       return point(t,lerp(arch(t),archTop(t)-.061,v),s*.495)
     }
     base.patch(3,1,prof,mul(col,rand(.89,1.057)),K.stone,s<0)
     const band=(u,v,offset=0)=>{
       const t=lerp(lo+.00057,hi-.00057,u)
       return point(t,arch(t)+v*.167,s*(.525+offset))
     }
     rim.patch(3,1,(u,v)=>band(u,v),shade,K.stone,s<0)
     for(let v of [0,1])rim.patch(3,1,(u,w)=>band(u,v,-w*.032),mul(shade,.796),K.stone,v===1)
   }
   const p=point((lo+hi)/2,archTop((lo+hi)/2)-.037,0)
   base.box(p,V(.114,.083,1.112),shade,K.stone)
 }
 for(let dir of [-1,1]){
   const on=(t,h=0)=>point(t,archTop(t)+h,.466*dir)
   for(let j=0;j<=10;j++){
     let u=j/10,p=on(u)
     const tall=j%5===0
     base.box(on(u,.183),V(.091,.372,.091),col,K.stone)
     for(let [h,w] of [[.044,.134],[.349,.107],[.389,.129]])base.box(on(u,h),V(w,.036,w),stoneC,K.stone)
     pole(rim,p,.407,.443,.046,stoneC,K.stone,.059,6)
     rim.ell(on(u,.466),V(.055,.067,.055),stoneC,K.stone,8,5)
     if(tall)rim.ell(on(u,.523),.021,gold,K.gold,7,4)
     if(j===10)continue
     const lerpAt=(f,h)=>on(u+.1*f,h)
     for(let [h,r] of [[.088,.038],[.295,.041],[.316,.027]]){
       rim.line(lerpAt(0,h),lerpAt(1,h),r,h===.295?col:stoneC,K.stone,8)
     }
     for(let k=1;k<=2;k++)rim.line(lerpAt(k/3,.089),lerpAt(k/3,.289),.0173,stoneC,K.stone,6)
   }
 }
 for(let t of [0,1]){
   base.box(point(t,.141,0),V(.37,.763,1.104),col,K.stone)
   base.box(point(t,.406,0),V(.376,.112,1.175),stoneC,K.stone)
 }
 add(base,'拾月桥');add(rim,'桥栏')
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
function jetty(add){
 const g=new Batch(),silk=new Batch()
 for(let j=1;j<walkway.length;j++){
   const [a,b]=walkway[j-1],[c,d]=walkway[j]
   const dx=c-a,dz=d-b,L=Math.hypot(dx,dz),theta=Math.atan2(dz,dx)
   const n=Math.ceil(L/.147)
   const at=(u,h,w=0)=>V(a+dx*u-dz*w/L,h,b+dz*u+dx*w/L)
   for(let i=0;i<n;i++){
      g.box(at((i+.5)/n,.539+(j%2)*.006),V(L/n-.005,.072,.786),mul(wood,rand(.738,1.062)),K.lacquer,theta)
   }
   for(let s of [-1,1]){
     g.beam(at(0,.462,s*.27),at(1,.462,s*.27),.11,.104,dark,K.lacquer)
     let N=Math.ceil(L/.641)
     for(let i=0;i<=N;i++){
       let p=at(i/N,0,s*.332)
       pole(g,p,-.18,.91,.042,deep)
       pole(g,p,.858,.927,.049,red)
       pole(g,p,.928,.948,.056,gold,K.gold)
       if(i===0&&s===1&&j===2||i===0&&s===1&&j===3){
         pole(g,p,.91,1.495,.027,deep)
         const bar=p.clone().add(V(-.29,1.472,.08))
         g.beam(p.clone().setY(1.472),bar,.031,.033,dark,K.lacquer)
         lantern(silk,bar.clone().add(V(.049,-.266,0)),.946)
       }
     }
     if(j===3&&s<0)continue
     for(let height of [.711,.854])g.beam(at(0,height,s*.332),at(1,height,s*.332),.044,.041,height>.8?red:deep,K.lacquer)
   }
 }
 // Splayed joists and cylindrical piles under the open veranda.
 const pt=(x,h,z)=>V(x,h,z).add(tea)
 for(let z of [-1.35,-.09,1.186,1.954]){
   for(let x of [-1.619,-.777,.777,1.619]){
     pole(g,pt(x,0,z),-.886,-.047,.071,dark)
     pole(g,pt(x,0,z),-.608,-.485,.079,stoneC,K.stone)
     g.line(pt(x,-.356,z),pt(x+Math.sign(x)*.315,-.123,z),.033,wood,K.lacquer,6)
   }
   g.box(pt(0,-.116,z),V(3.88,.127,.14),dark,K.lacquer)
 }
 times(24,i=>g.box(pt(0,-.034,-1.508+.154*i),V(3.868,.067,.149),mul(wood,rand(.826,1.157)),K.lacquer))
 for(let side of [-1,1]){
   for(let i=0;i<7;i++){
     let p=pt(1.838*side,0,-1.45+i*.568)
     pole(g,p,.0,.363,.031,deep)
     pole(g,p,.348,.378,.038,gold,K.gold)
   }
   for(let h of [.106,.307])g.box(pt(1.838*side,h,.246),V(.052,.046,3.453),red,K.lacquer)
 }
 for(let i=0;i<5;i++){
    let a=tea.x+.622+i*.245
    for(let s of [1,-1])pole(g,V(a,0,1.874+s*.282),-.294,.381,.037,deep)
    g.box(V(a,.374,1.874),V(.235,.066,.783),mul(wood,rand(.794,1.09)),K.lacquer)
 }
 for(let i=0;i<3;i++)g.box(V(10.631,.572-i*.083,1.286+i*.119),V(.675,.095,.147),wood,K.lacquer)
 add(g,'九曲栈');add(silk,'渡灯')
}
function lattice(g,center,w,h,turn=0){
 const point=(x,y,z=.0)=>center.clone().add(V(cos(turn)*x-sin(turn)*z,y,sin(turn)*x+cos(turn)*z))
 const bar=(x,y,sx,sy,d=.034,c=deep)=>g.box(point(x,y),V(sx,sy,d),c,K.lacquer,turn)
 g.box(point(0,0,-.018),V(w,h,.016),rgb(0xf2cc96),K.paper,turn)
 for(let s of [-1,1]){
   bar(s*w*.5,0,.044,h+.038,.061)
   bar(0,s*h*.5,w+.047,.036,.056)
   bar(0,s*h*.334,w,.018)
   bar(w*.287*s,0,.015,h)
 }
 bar(0,0,w,.019)
 bar(0,0,.018,h)
 for(let s of [-1,1])for(let t of [-1,1]){
   bar(s*.145*w,t*.419*h,.014,.163*h)
   bar(s*.384*w,t*.158*h,.198*w,.014)
 }
 // Rotated lozenge over the central cross.
 const x=Math.min(w*.231,h*.177)
 g.tube(row(4,a=>point(sin(tau*a)*x,cos(tau*a)*x,.023)),.013,red,K.lacquer,5)
}
function teaHouse(add){
 const wall=new Batch(),roof=new Batch(),silk=new Batch(),teaSet=new Batch()
 const at=(x,y,z)=>V(x,y,z).add(tea)
 // Painted plaster, exposed beams, carved side windows, sliding paper doors.
 for(let s of [-1,1]){
   for(let x of [-1.48,-.519,.519,1.48]){
     let p=at(x,0,1*s)
     pole(wall,p,0,.143,.084,stoneC,K.stone)
     pole(wall,p,.143,1.517,.061,deep)
     pole(wall,p,.168,.184,.065,gold,K.gold)
     for(let i=0;i<3;i++){
       wall.box(at(x,1.291+.068*i,s*(1.053+i*.053)),V(.149,.064,.216+.143*i),i===1?red:wood,K.lacquer)
     }
   }
   for(let x of [-1.04,1.04]){
      wall.box(at(x,.713,s*.973),V(.891,1.353,.071),ivory,K.stone)
      wall.box(at(x,.139,s*1.022),V(.891,.273,.076),wood,K.lacquer)
      lattice(wall,at(x,.857,s*1.047),.706,.773,s>0?0:pi)
   }
   for(let [y,h,d,c] of [[.044,.086,2.08,deep],[1.323,.099,2.061,wood],[1.405,.041,2.157,gold],[1.486,.125,2.198,deep]]){
     wall.box(at(0,y,s*d*.5),V(3.176,h,.112),c,c===gold?K.gold:K.lacquer)
   }
   // Plaster gable ends, stepped horse-head walls and a circular tracery window.
   wall.box(at(1.463*s,.754,0),V(.091,1.431,1.936),ivory,K.stone)
   wall.box(at(1.463*s,.141,0),V(.137,.277,1.947),stoneC,K.stone)
   const center=at(1.524*s,.84,0)
   wall.ell(center,V(.022,.397,.397),rgb(0xf1c387),K.paper,32,20)
   const circle=(u,r=.407)=>center.clone().add(V(.027*s,r*sin(u*tau),r*cos(u*tau)))
   for(let r of [.407,.361])wall.tube(row(32,t=>circle(t,r)),r>.4?.032:.012,deep,K.lacquer,7)
   for(let i=-2;i<=2;i++){
      let z=i*.13,h=Math.sqrt(.36**2-z*z)
      for(let f of [0,1]){
        wall.line(center.clone().add(V(.027*s,f?z:-h,f?-h:z)),center.clone().add(V(.027*s,f?z:h,f?h:z)),.012,wood,K.lacquer,5)
      }
   }
   // A roof with a straight ridge, swept ends and curled drip tiles.
   const tiled=(u,v,drop=0)=>{
     let t=2*u-1
     let x=t*(1.823+.128*v)
     let z=s*(.009+1.52*v)
     let y=1.506+.853*(1-v)**2.03+.046*v**6+(.09+.217*v*v)*t**8+drop
     return at(x,y,z)
   }
   const count=49
   roof.patch(count*5,23,(u,v)=>tiled(u,v,.026*(.5+.5*cos(u*tau*count))**2),(u,v)=>mul(slate,(.77+.19*v)*(.904+.098*cos(u*tau*count))),K.roof,s>0)
   roof.patch(42,14,(u,v)=>tiled(u,v,-.063),dark,K.lacquer,s<0)
   for(let j=0;j<=count;j++){
      let u=j/count
      roof.ell(tiled(u,1,-.002),V(.036,.037,.027),ink,K.roof,7,5)
      roof.ell(tiled(u,1,-.002).add(V(0,0,s*.021)),.016,slate,K.roof,6,4)
      roof.tube(row(8,v=>tiled(u,.528+.45*v,-.089)),.023,wood,K.lacquer,6)
   }
   for(let [h,r,c] of [[-.035,.031,ink],[-.072,.026,wood],[-.097,.017,deep]])roof.tube(row(46,u=>tiled(u,1,h)),r,c,c===ink?K.roof:K.lacquer,7)
   for(let e of [0,1]){
      const curve=row(28,v=>tiled(e,v,.003))
      curve.push(tiled(e,1,.135).add(V(e?.086:-.086,0,s*.028)))
      roof.tube(curve,curve.map((_,i)=>i===29?.011:.065),ink,K.roof,8)
      roof.tube(curve.map(p=>p.clone().addScaledVector(up,.061)),.016,slate,K.roof,6)
   }
   wall.patch(14,1,(v,h)=>at(s*1.46,lerp(1.442,1.491+.871*(1-v)**2,h),v),ivory,K.stone,s>0)
   wall.patch(14,1,(v,h)=>at(s*1.46,lerp(1.442,1.491+.871*(1-v)**2,h),-v),ivory,K.stone,s<0)
   for(let x of [-1.353,1.353]){
     lantern(silk,at(x,1.112,s*1.308),1.37)
     wall.box(at(x,1.488,s*1.187),V(.098,.075,.497),deep,K.lacquer)
   }
 }
 roof.tube(row(44,u=>at((2*u-1)*1.894,2.39+.148*(2*u-1)**8,0)),.073,ink,K.roof,10)
 for(let s of [-1,1]){
   roof.curve([at(s*1.638,2.45,0),at(s*1.767,2.576,0),at(s*1.782,2.73,0),at(s*1.649,2.681,0)],[.082,.093,.043,.008],ink,K.roof,9,13)
 }
 lattice(wall,at(0,.763,-1.03),.872,1.084,pi)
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
 // Gilded bird-shaped ridge plate and a roll-up bamboo blind.
 wall.box(at(0,1.366,1.139),V(.712,.154,.052),gold,K.gold)
 wall.box(at(0,1.366,1.154),V(.681,.126,.036),rgb(0x1d4442),K.lacquer)
 for(let i=-1;i<=1;i++){
   let p=at(.157*i,1.363,1.177)
   wall.tube(row(5,u=>p.clone().add(V(.052*cos(u*tau),.04*sin(u*tau*2),0))),.006,gold,K.gold,5)
 }
 for(let x of [-1.652,1.652])for(let z of [1.321,-1.268]){
    pole(wall,at(x,0,z),0,1.535,.048,wood)
    pole(wall,at(x,0,z),0,.123,.074,stoneC,K.stone)
 }
 add(wall,'临水茶舍');add(roof,'黛瓦');add(silk,'茶灯');add(teaSet,'茶席')
 const doors=[]
 for(let s of [-1,1]){
    const g=new Batch()
    lattice(g,at(s*.232,.786,1.102),.431,1.052)
    g.box(at(s*.232,.172,1.102),V(.463,.221,.062),wood,K.lacquer)
    g.box(at(s*.053,.642,1.152),V(.025,.154,.016),gold,K.gold)
    doors.push(add(g,'槅扇'))
 }
 return doors
}

// Fine joinery that stays readable at the close viewpoints. The main masses
// above establish the silhouette. These pieces add the structural language
// seen in Jiangnan timber buildings, including bracket sets, fascia, gutters,
// and the small suspended bells below deep eaves.
function architecturalDetails(add){
 const woodwork=new Batch(),roofwork=new Batch(),stonework=new Batch(),bells=new Batch()
 const bracket=(p,axis,scale=1)=>{
   const a=axis.clone().normalize(), side=V(-a.z,0,a.x)
   const q=p.clone()
   woodwork.box(q.clone().addScaledVector(up,.012*scale),V(.18*scale,.035*scale,.065*scale),deep,K.lacquer,Math.atan2(a.z,a.x))
   woodwork.beam(q.clone().addScaledVector(a,-.13*scale).addScaledVector(up,.03*scale),q.clone().addScaledVector(a,.18*scale).addScaledVector(up,.03*scale),.022*scale,.053*scale,red,K.red)
   woodwork.beam(q.clone().addScaledVector(side,-.12*scale).addScaledVector(up,.058*scale),q.clone().addScaledVector(side,.12*scale).addScaledVector(up,.058*scale),.016*scale,.042*scale,gold,K.gold)
   woodwork.box(q.clone().addScaledVector(up,.087*scale),V(.072*scale,.028*scale,.102*scale),jade,K.lacquer,Math.atan2(a.z,a.x))
 }
 // Pagoda bracket sets sit between each column and the three eaves. They are
 // deliberately shallow so the repeated layers remain legible from a distance.
 const turn=pi/8,step=tau/8
 for(const [h,r,post] of [[.792,1.188,1.41],[1.376,.907,1.226],[2.48,.806,1.067]]){
   for(let i=0;i<8;i++){
     const a=turn+i*step,p=tower.clone().add(polar(a,r-.02,h+post-.155))
     bracket(p,polar(a),.92-.12*(h>2))
     const e=p.clone().addScaledVector(p.clone().sub(tower).setY(0).normalize(),.17)
     roofwork.beam(p.clone().addScaledVector(up,.12),e.clone().addScaledVector(up,.12),.018,.08,ink,K.roof)
     bells.line(e.clone().addScaledVector(up,-.03),e.clone().addScaledVector(up,-.17),.005,deep,K.red,5)
     bells.ell(e.clone().addScaledVector(up,-.19),V(.024,.031,.024),gold,K.gold,8,5)
   }
 }
 // Tea house eaves receive exposed purlin ends, rain gutters, and paired
 // bracket arms above each sliding screen.
 for(let s of [-1,1]){
   for(let x of [-1.48,-.519,.519,1.48]){
     const p=tea.clone().add(V(x,1.52,s*1.05))
     bracket(p,V(1,0,0),.72)
     roofwork.beam(p.clone().add(V(-.32,.055,0)),p.clone().add(V(.32,.055,0)),.021,.054,wood,K.lacquer)
   }
   const gutterY=1.487
   roofwork.tube(row(42,u=>tea.clone().add(V(-1.86+3.72*u,gutterY,s*1.56))),.038,ink,K.roof,8)
   for(let x of [-1.73,1.73]){
     const top=tea.clone().add(V(x,gutterY,s*1.56)),bottom=tea.clone().add(V(x,.74,s*1.56))
     roofwork.tube([top,top.clone().add(V(0,-.14,0)),bottom],.016,gold,K.brass,7)
   }
 }
 // A restrained stone relief repeats the shallow circular language of the
 // moon gate on the bridge's side panels.
 for(let t of [.16,.34,.5,.66,.84]){
   const x=lerp(spanA,spanB,t),y=archTop(t)-.13,p=V(x,y,bridgeZ-.531)
   stonework.tube(row(20,u=>p.clone().add(polar(tau*u,.065,.0))),.009,stoneC,K.stone,6)
   stonework.ell(p.clone().addScaledVector(up,.004),V(.018,.018,.018),gold,K.gold,6,4)
 }
 // Timber jetty posts get diagonal knee braces and visible board end grain.
 for(let s of [-1,1]){
   for(let i=0;i<7;i++){
     const p=tea.clone().add(V(s*1.838,.05,-1.45+i*.568))
     woodwork.beam(p.clone().add(V(0,.01,0)),p.clone().add(V(-s*.23,.34,.17)),.024,.052,deep,K.lacquer)
   }
 }
 add(woodwork,'木构斗拱细部');add(roofwork,'檐沟与椽头');add(stonework,'桥石雕饰');add(bells,'檐下风铃')
}
export function architecture(add){
  towerIsland(add)
  archBridge(add)
  const bell=pagoda(add)
  jetty(add)
  const doors=teaHouse(add)
  architecturalDetails(add)
  return {bell,doors}
}
