// Local coordinates are in metres. All the work goes into the owning mesh,
// so that a finial, a bracket and the roof underneath share one pick target.
import {V,up,polar,rgb,mix,mul,sin,cos,tau,pi,lerp} from './math.js'
import {K} from './geo.js'
export const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const brown=rgb(0x56291e),clay=rgb(0x444f5b),tileShade=rgb(0x27323f),bronze=rgb(0xb88c4d)
const delta=(a,b)=>b.clone().sub(a)
const rise=(p,h)=>p.clone().addScaledVector(up,h)

// A rectangular member in three dimensions. The broad face follows the
// offset plane even on a sloping rail or the back of a bench.
export function bar(g,a,b,h,d,col,k=K.lacquer,normal=null){
 const x=delta(a,b),len=x.length()
 if(len<1e-6)return
 x.divideScalar(len)
 const z=normal?normal.clone():V().crossVectors(x,Math.abs(x.y)>.999?V(1,0,0):up)
 z.addScaledVector(x,-x.dot(z)).normalize()
 const y=V().crossVectors(z,x).normalize()
 const axes=[x,y,z],sizes=[len,h,d],p=a.clone().lerp(b,.5)
 for(let axis=0;axis<3;axis++)for(let s of [-1,1]){
   const u=(axis+1)%3,v=(axis+2)%3,base=g.n,n=axes[axis].clone().multiplyScalar(s)
   for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const t=p.clone().addScaledVector(n,sizes[axis]/2)
       .addScaledVector(axes[u],i*sizes[u]/2).addScaledVector(axes[v],j*sizes[v]/2)
     g.v(t,n,col,k,(u===0?i:v===0?j:s)*len*.5,(u===0?j*sizes[v]:i*sizes[u])*.5)
   }
   if(s===1)g.quad(base,base+1,base+2,base+3)
   else g.quad(base,base+3,base+2,base+1)
 }
}

// Projecting timber with a concave stepped underside, cut from one profile.
function arm(g,p,dir,len,ht,depth,col){
 const side=V(-dir.z,0,dir.x)
 const at=(x,y,z)=>p.clone().addScaledVector(dir,x*len).addScaledVector(up,ht*y).addScaledVector(side,depth*z)
 const xs=[-1,-.8,-.61,-.36,-.27,.27,.36,.61,.8,1], ys=[.62,.54,.2,.18,0,0,.18,.2,.54,.62]
 for(const s of [-.5,.5])g.patch(9,1,(u,v,i)=>at(xs[i],lerp(ys[i],1,v),s),col,K.lacquer,s<0)
 g.patch(9,1,(u,v,i)=>at(xs[i],ys[i],v-.5),mul(col,.77),K.lacquer)
 g.patch(1,1,(u,v)=>at(2*u-1,1,v-.5),col,K.lacquer,true)
 for(const s of [-1,1])g.patch(1,1,(u,v)=>at(s,.62+.38*u,v-.5),col,K.lacquer,s<0)
}
export function corbel(g,p,azimuth,reach,scale,paint){
 const [base,body,cap,trim]=paint,dir=polar(azimuth),across=polar(azimuth+pi/2)
 const at=(x,y,z=0)=>p.clone().addScaledVector(dir,x*reach).addScaledVector(up,y*scale).addScaledVector(across,z*scale)
 const dou=(x,y,z,r,c)=>{
   g.box(at(x,y+.022,z),V(r,.043,r).multiplyScalar(scale),c,K.lacquer,azimuth)
   g.box(at(x,y+.046,z),V(r+.023,.013,r+.023).multiplyScalar(scale),trim,K.lacquer,azimuth)
 }
 dou(0,0,0,.124,base)
 arm(g,at(0,.045),across,.172*scale,.074*scale,.081*scale,body)
 arm(g,at(.357,.061),dir,reach*.64,.069*scale,.071*scale,body)
 for(const side of [-1,1])dou(0,.116,.123*side,.061,cap)
 dou(.723,.129,0,.072,cap)
 arm(g,at(.716,.177),across,.188*scale,.063*scale,.067*scale,body)
 bar(g,at(-.14,.185),at(.935,.185),.048*scale,.063*scale,cap)
}

// An openwork apron. Its top rail and the two stepped returns meet the
// lintel and jambs. The large opening in the middle stays clear.
export function fret(g,point,w,H,c,light){
 const p=(x,y)=>point(x/w,-y*H)
 const l=(a,b,d=.015,col=c)=>bar(g,p(...a),p(...b),d,.027,col)
 l([0,.35],[w,.35],.022)
 l([0,.045],[w,.045],.018,light)
 const cells=Math.max(5,Math.round(w/.083))
 for(let j=1;j<cells;j++)l([j*w/cells,.045],[j*w/cells,.35],j%2?.013:.009,j%2?c:light)
 for(const s of [0,1]){
   const path=[[0,1],[.122,1],[.122,.66],[.221,.66],[.221,.35]]
   const at=([x,y])=>[(s+(1-2*s)*x)*w,y]
   for(let i=1;i<path.length;i++)l(at(path[i-1]),at(path[i]),.019)
   l(at([.064,.35]),at([.064,1]))
   l(at([.064,.69]),at([.122,.69]),.012,light)
   l(at([.166,.35]),at([.166,.66]),.012,light)
 }
}

// Rail infill in a rectangular, raked or polygonal bay. Units along the
// baseline are fractional. Vertical units are relative to the lower rail.
export function meander(g,p,low,high,c,light,d=.015){
 const at=(x,y)=>p(x,lerp(low,high,y))
 const edge=(a,b,tint=c)=>bar(g,at(...a),at(...b),d,d*1.35,tint)
 for(let s of [0,1]){
   const path=[[.07,0],[.07,.52],[.32,.52],[.32,1]]
   const xy=([x,y])=>[s+(1-2*s)*x,y]
   for(let j=1;j<path.length;j++)edge(xy(path[j-1]),xy(path[j]))
   edge(xy([.195,.52]),xy([.195,1]),light)
 }
 for(const line of [[[.32,.52],[.68,.52]],[[.42,.52],[.42,0]],[[.58,.52],[.58,0]],[[.42,.18],[.58,.18]]])edge(...line)
}

// Cut diamond mullions against the inside of a real frame. The XY point
// function includes the outward offset, so neither half is hidden by paper.
export function diamonds(g,p,width,height,nx,ny,col,rod=.011,depth=.022){
 const face=delta(p(0,0,0),p(0,0,1)).normalize()
 const at=(x,y)=>p((x/nx-.5)*width,(y/ny-.5)*height,0)
 for(let s of [-1,1])for(let b=s<0?1:1-nx;b<(s<0?ny+nx:ny);b++){
   const left=Math.max(0,s===1?-b:b-ny),right=Math.min(nx,s===1?ny-b:b)
   if(right-left>.001)bar(g,at(left,b+s*left),at(right,b+s*right),rod,depth,col,K.lacquer,face)
 }
 for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){
   if((i+j)%2)continue
   const a=at(i,j)
   g.line(a,a.clone().addScaledVector(face,depth*.74),rod*1.36,mix(col,bronze,.27),K.lacquer,6,rod*1.18,true)
 }
}

// A continuous bed of shallow pans, convex covers, and independently
// lapped courses. Duplicate vertices at each lap let the exposed edge cast
// a thin shadow. End tiles are perpendicular to the actual drip edge.
export function tileRoof(g,surface,cols,courses,slate,scale=1){
 const rib=(u,v)=>.022*scale*(.5+.5*cos(u*tau*cols))**1.5*(.18+.82*v**.61)
 for(let j=0;j<courses;j++){
   const at=(u,t)=>{
     const v=(j+t)/courses
     return rise(surface(u,v),rib(u,v)+scale*(.002+.011*t))
   }
   const divisions=cols*6,steps=j<2?3:2
   const face=(u,t)=>mul(slate,(.83+.17*(j+t)/courses)*(.943+.057*cos(u*tau*cols))*(.968+.043*sin(28.54*Math.floor(cols*u+.002)+j*3.65))*(.935+.088*t))
   g.patch(divisions,steps,at,face,K.tile,false,n=>n.y<0?n.negate():n,(u,t)=>[u*cols,t])
   g.patch(divisions,1,(u,t)=>rise(at(u,1),-(j===courses-1?.023:.012)*scale*t),mul(slate,.61),K.roof,false,n=>n.y>0?n.negate():n)
 }
 const front=u=>surface(u,1),dir=u=>delta(surface(u,.96),front(u)).setY(0).normalize()
 for(let j=0;j<cols;j++){
   const u=j/cols,mid=(j+.5)/cols,f=dir(u),p=front(u),end=p.clone().addScaledVector(f,.019*scale)
   const r=Math.min(.033*scale,p.distanceTo(front((j+1)/cols))*.397)
   g.line(p.clone().addScaledVector(f,-r*1.09),end,r,tileShade,K.roof,9,r,true)
   const tip=end.clone().addScaledVector(f,r*.17)
   g.line(end,tip,r*.72,mix(clay,slate,.65),K.roof,8,r*.65,true)
   g.line(tip,tip.clone().addScaledVector(f,.004*scale),r*.29,tileShade,K.roof,6,r*.33,true)
   // The lip of each pan is a separate, shallow heart-shaped drip tile.
   g.patch(4,1,(s,t)=>{
     const a=(j+.194+s*.612)/cols
     return rise(front(a),-r*(.08+t*(.57+.62*sin(pi*s)**1.8))).addScaledVector(dir(mid),.009*scale)
   },mul(slate,.87),K.roof,false,()=>dir(mid))
 }
}
export function eaveBell(g,anchor,size=1){
 const p=(x,y,z)=>anchor.clone().add(V(x*size,y*size,z*size))
 g.line(p(0,0,0),p(0,-.127,0),.005*size,brown,K.lacquer,5)
 g.ell(p(0,-.121,0),.016*size,bronze,K.brass,7,4)
 g.line(p(0,-.127,0),p(0,-.187,0),.023*size,bronze,K.brass,10,.041*size,true)
 g.line(p(0,-.18,0),p(0,-.193,0),.047*size,bronze,K.brass,10,.046*size,true)
 g.line(p(0,-.19,0),p(0,-.262,0),.004*size,brown,K.lacquer,5)
 g.ell(p(0,-.254,0),V(.014,.032,.009).multiplyScalar(size),rgb(0xa43920),K.red,6,4)
}
