import {V,rgb,up,mul,mix,pi,tau,sin,cos,polar,lerp,randFactory,times,abs} from './math.js'
import {Batch,K} from './geo.js'
import {bar,row,tileRoof,eaveBell,corbel,fret,diamonds,meander} from './joinery.js'
import {ivory,red,deep,dark,wood,gold,slate,ink,jade,stoneC,bark,black,lantern,pole,lathe} from './finishes.js'
import {plaque} from './plaques.js'

export const spanA=-8.38,spanB=-5.31,bridgeZ=-.43
export const walkway=[[5.42,-.86],[6.76,-.86],[7.31,1.16],[9.45,1.16]]
export const archTop=t=>.545+.588*(1-(t*2-1)**2)
export function archBridge(add,rand){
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

export function jetty(add,tea,rand){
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
