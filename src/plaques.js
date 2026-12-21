import {V,rgb,mul,up} from './math.js'
import {K} from './geo.js'
import {bar} from './joinery.js'

// Small hand-drawn inscriptions. The polylines describe brush centrelines
// on a twelve-unit grid. No system font or transparent sprite is required.
const pen={
 云:'2,2 9.8,1.6|.6,5.1 11,4.7|5.2,5 3.9,7.3 1.9,9.9 9.3,9|7.5,7 9.8,9.1 10.9,10.8',
 汀:'1.2,1.7 3.2,3.1|.6,4.9 2.4,6|1.2,9.2 2,10.1 3.7,6.5|4.1,2.4 11.5,2.1|8.4,2.5 8.4,10.1 7.9,10.9 6.1,10.1',
 茶:'.9,2.6 10.9,2.1|3.7,.7 4,3.8|8.2,.5 7.6,3.6|6,3.3 4.1,5.4 .6,7.2|6,3.6 8.6,5.4 11.4,6.6|2.7,7.1 9.1,6.7|6,5.6 6,11.1|4,8.2 2.1,10.2|8,8.1 10.4,10.2',
 舍:'6,.6 3.8,2.6 .5,4.5|6,.7 8.5,2.6 11.5,4|3,4.2 8.7,3.9|6,3 6,6.4|1.2,6.6 10.8,6.2|2.8,7.7 3.1,11.2|3,8 9.1,7.6 8.7,11.1|3.2,10.6 8.7,10.4',
 听:'.8,3 1.2,8.7|1,3.4 3.8,3.1 3.6,8.1|1.1,7.9 3.6,7.7|10.2,1 5.9,2.2 5.7,6.4 5,9.2 3.6,10.9|5.9,5.3 11.3,4.8|8.9,5 8.8,11.3',
 雨:'.8,1.5 11.2,1.2|1.6,3.7 1.6,11|1.5,4.1 10.5,3.7 10.5,10.5 10,11.1 8.6,10.5|6,1.5 6,10.9|3,5.5 4.4,6.3|3,8 4.5,8.9|7.3,5.5 8.7,6.2|7.3,8 8.7,8.7',
 亭:'5.5,.4 6.3,1.6|1.6,2.2 10.5,1.9|3.2,3.3 3.5,5.5 8.5,5.3 8.8,3.2 3.3,3.5|1.6,6.2 1,7.8|1.7,6.5 11,6.2 10.4,7.6|3,8.2 9,8|6.2,8.2 6,11.2 4.5,10.7',
 栖:'.4,3.8 4.5,3.4|2.8,.7 2.7,11|2.5,4.1 .5,8.1|2.8,4.9 4.1,6.6|4.8,1.6 11.5,1.2|5,4.4 5.1,10.9|5,4.6 11,4.3 10.8,10.8|7.1,1.9 7,6 5.7,8.5|8.9,1.7 8.9,7.5 10.6,7.5|5.2,10.3 10.8,10',
 霞:'2,1 10,.8|1.4,2.1 .8,4|1.5,2.3 11,2 10.6,3.9|6,1 6,4.7|2.7,3.5 4.5,3.4|7.4,3.3 9.3,3.2|1.7,5.2 1.7,11.5|1.7,5.4 5,5.2 4.8,6.9 1.8,7|1.9,8.5 4.8,8.3|2,10 5.1,9.8|6.8,5.1 10.3,5 10.1,6.7 7,6.8|6.5,8 10.4,7.8 8.3,9.9 5.6,11.3|6.8,8.2 9.1,10 11.4,11',
 塔:'.4,4.6 3.7,4.1|2.1,1.6 2.1,9|.4,9.8 3.8,8|4.2,2.4 11.1,2|6,.7 6.2,3.5|9.6,.6 9.1,3.6|7.6,3 5.8,5.2 3.9,6.6|7.6,3.3 9.7,5.3 11.6,6.2|5.6,6.4 9.5,6.1|5,7.9 5.3,11.2|5.3,8 10,7.7 9.8,11|5.4,10.6 9.7,10.4',
}
export function plaque(g,origin,out,words,w,h){
 const face=out.clone().normalize(),right=V(face.z,0,-face.x)
 const p=(x,y,z=0)=>origin.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(face,z)
 const wood=rgb(0x50291c),lacquer=rgb(0x183c3c),gold=rgb(0xecc580)
 const panel=(width,height,d,z,c,k)=>bar(g,p(-width/2,0,z),p(width/2,0,z),height,d,c,k,face)
 panel(w+.023,h+.018,.038,-.019,wood,K.lacquer)
 panel(w,h,.014,.004,mul(gold,.83),K.brass)
 panel(w-.017,h-.016,.008,.012,lacquer,K.lacquer)
 const size=Math.min(h*.723,w/(words.length*1.23+.47)),unit=size/12
 for(const [i,ch] of [...words].entries()){
   const offset=(i-(words.length-1)*.5)*size*1.215
   for(const stroke of pen[ch].split('|')){
     const path=stroke.split(' ').map(q=>q.split(',').map(Number)).map(([x,y])=>p(offset+(x-6)*unit,(6-y)*unit,.017))
     for(let j=1;j<path.length;j++){
       const a=path[j-1],b=path[j]
       const n=V().crossVectors(face,b.clone().sub(a)).normalize()
       g.patch(1,1,(s,t)=>a.clone().lerp(b,s).addScaledVector(n,(t-.5)*unit*(1.02-.32*s)),gold,K.gold,false,()=>face)
     }
   }
 }
 for(let s of [-1,1])g.ell(p(s*(w*.5-.026),0,.018),.006,gold,K.brass,6,4)
}
