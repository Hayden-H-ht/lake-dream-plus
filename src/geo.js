import {T,V,up,right,forward,tau,pi,cos,sin,lerp,clamp,polar,rng,noise,rgb,mul} from './math.js'

// Shared surface tags for the beauty, mirrored and shadow passes.
export const K={rock:0, soil:1, wood:2, leaf:3, grass:4, roof:5, red:6, gold:7,
  stone:8, petal:9, pad:10, bird:11, moss:12, snowbud:13, koi:14, lotus:15, twig:16, fern:17, lacquer:18, paper:19, glow:20, peach:21,
  summer:22, fruit:23, bug:24, snow:25, brass:26, evergreen:27, wick:28, stalk:29, floe:30, freePetal:31,
  tile:32, lime:33, timber:34, weave:35}
export class Batch {
  constructor(kind=0) {
    this.kind=kind
    this.n=0; this.i=0
    this.data=new Float32Array(12*2048)
    this.index=new Uint32Array(4096)
  }
  // Interleave position, normal, display-space tint, material tag, local coordinates.
  v(p,n,c,k=this.kind,u=0,w=0){
    if(this.n*12===this.data.length){let a=new Float32Array(this.data.length*2);a.set(this.data);this.data=a}
    const d=this.data,i=this.n*12
    d[i]=p.x;d[i+1]=p.y;d[i+2]=p.z
    d[i+3]=n.x;d[i+4]=n.y;d[i+5]=n.z
    d[i+6]=c[0];d[i+7]=c[1];d[i+8]=c[2]
    d[i+9]=k;d[i+10]=u;d[i+11]=w
    return this.n++
  }
  tri(a,b,c){
    if(this.i+3>this.index.length){let x=new Uint32Array(this.index.length*2);x.set(this.index);this.index=x}
    this.index[this.i++]=a;this.index[this.i++]=b;this.index[this.i++]=c
  }
  quad(a,b,c,d){this.tri(a,b,d);this.tri(b,c,d)}
  mesh(mat,name) {
    let g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(this.data.slice(0,this.n*12),12)
    for(let [attr,off] of [['position',0],['normal',3],['tint',6],['detail',9]])
      g.setAttribute(attr,new T.InterleavedBufferAttribute(buffer,3,off))
    g.setIndex(new T.BufferAttribute(this.index.slice(0,this.i),1))
    g.computeBoundingSphere()
    this.index=this.data=null
    let mesh=new T.Mesh(g,mat)
    mesh.name=name
    return mesh
  }
  // A general two-parameter patch. Supports folded, curved and corrugated surfaces.
  patch(n,m,point,color,kind=this.kind,flip=false,normal=null,info=null) {
    const stride=n+1, base=this.n,points=[]
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)points.push(point(i/n,j/m,i,j))
    const a=V(),b=V(),normalV=V()
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const q=j*stride+i,p=points[q]
      a.subVectors(points[q+(i<n?1:0)],points[q-(i?1:0)])
      b.subVectors(points[q+(j<m?stride:0)],points[q-(j?stride:0)])
      normalV.crossVectors(a,b).normalize()
      if(flip)normalV.negate()
      let no=normal?normal(normalV,p,i/n,j/m,i,j):normalV
      const c=typeof color==='function'?color(i/n,j/m,p,no,i,j):color
      let st=info?info(i/n,j/m,p,i,j):[i/n,j/m]
      this.v(p,no,c,kind,st[0],st[1])
      if(j&&i){
        const k=base+q-stride-1
        if(!flip)this.quad(k,k+1,k+stride+1,k+stride)
        else this.quad(k,k+stride,k+stride+1,k+1)
      }
    }
    return this
  }
  tube(points,radii,color,k=this.kind,sides=8,cap=false,rough=0) {
    let tangent=V(),axis=V(),prev=V(),cross=V(),cur=V(),pos=V()
    const first=this.n,count=points.length
    for(let i=0;i<count;i++){
      let p=points[i],r=typeof radii==='number'?radii:radii[i]
      let c=typeof color==='function'?color(i/(count-1),p):color
      tangent.subVectors(points[Math.min(count-1,i+1)],points[Math.max(0,i-1)]).normalize()
      if(i===0)prev.copy(Math.abs(tangent.y)<.95?up:right)
      axis.crossVectors(tangent,prev).normalize()
      cross.crossVectors(axis,tangent).normalize()
      prev.copy(cross)
      for(let j=0;j<=sides;j++){
        let t=j*tau/sides
        cur.copy(axis).multiplyScalar(cos(t)).addScaledVector(cross,sin(t))
        let f=rough?rough*(.54*sin(5*t+i*.32)+.29*sin(9*t-i*.03)+.26*noise(j*1.5,i*.34)):0
        pos.copy(p).addScaledVector(cur,r*(1+f))
        let idx=this.v(pos,cur,rough?mul(c,1+f*.9):c,k,j/sides,i/(count-1))
        if(j&&i)this.quad(idx-sides-2,idx-sides-1,idx,idx-1)
      }
    }
    if(cap)for(let i of [0,count-1]){
      const n=points[i].clone().sub(points[i===0?1:count-2]).normalize()
      let c=typeof color==='function'?color(i/(count-1),points[i]):color
      let index=this.v(points[i],n,c,k)
      let base=first+(sides+1)*i
      for(let j=0;j<sides;j++)this.tri(index,base+j,base+j+1)
    }
  }
  line(a,b,r,c,k=this.kind,n=8,r2=r,closed=false){this.tube([a,b],[r,r2],c,k,n,closed)}
  curve(pts,r,c,k=this.kind,n=8,m=14,rough=0){
    const path=new T.CatmullRomCurve3(pts).getPoints(m)
    const rad=path.map((p,i)=>{let u=i*(r.length-1)/m;return lerp(r[Math.floor(u)],r[Math.min(Math.ceil(u),r.length-1)],u%1)})
    this.tube(path,rad,c,k,n,true,rough)
    return path
  }
  ell(p,r,c,k=this.kind,n=10,m=7){
    let pos=V(),no=V(),base=this.n
    if(typeof r==='number')r=V(r,r,r)
    for(let j=0;j<=m;j++){
      let a=pi*j/m
      for(let i=0;i<=n;i++){
        let t=tau*i/n,x=cos(t)*sin(a),y=cos(a),z=sin(t)*sin(a)
        pos.set(x*r.x,y*r.y,z*r.z).add(p)
        no.set(x/r.x,y/r.y,z/r.z).normalize()
        let q=this.v(pos,no,c,k,i/n,j/m)
        if(i&&j)this.quad(q-n-2,q-n-1,q,q-1)
      }
    }
  }
  box(p,size,col,k=this.kind,ang=0){
    const axes=[polar(ang),up,polar(ang+pi*.5)]
    for(let a=0;a<3;a++)for(let s of [-1,1]){
      let n=axes[a].clone().multiplyScalar(s),base=this.n
      let u=(a+1)%3,v=(a+2)%3
      for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const t=p.clone().addScaledVector(n,size.getComponent(a)*.5)
         .addScaledVector(axes[u],size.getComponent(u)*i*.5).addScaledVector(axes[v],size.getComponent(v)*j*.5)
        this.v(t,n,col,k,(i+1)*.5,(j+1)*.5)
      }
      this.quad(base,base+1,base+2,base+3)
    }
  }
  beam(a,b,h,d,c,k=this.kind){
    this.box(a.clone().lerp(b,.5),V(a.distanceTo(b),h,d),c,k,Math.atan2(b.z-a.z,b.x-a.x))
  }
}
export function rootOf(scene,mat){
  return (batch,name)=>{
    const obj=batch.mesh(mat,name)
    scene.add(obj)
    return obj
  }
}
