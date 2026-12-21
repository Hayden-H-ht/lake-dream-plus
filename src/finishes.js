import {V,rgb,up,polar,tau,pi,sin,cos,mul,lerp} from './math.js'
import {K} from './geo.js'

export const ivory=rgb(0xf1ebdf), red=rgb(0x9e4229), deep=rgb(0x64261c),dark=rgb(0x48251c),
  wood=rgb(0x86452c),gold=rgb(0xc79b54), slate=rgb(0x566572),ink=rgb(0x283342),
  jade=rgb(0x33615d),stoneC=rgb(0xbdb7a4),bark=rgb(0x493329),black=rgb(0x321d19)
export function pole(g,p,h1,h2,r,c,k=K.lacquer,r2=r,n=10){
  g.line(p.clone().addScaledVector(up,h1),p.clone().addScaledVector(up,h2),r,c,k,n,r2,true)
}
export function lathe(g,p,points,col,k=K.brass,n=24) {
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
