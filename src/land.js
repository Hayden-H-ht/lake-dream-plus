import {T,V,rgb,up,mix,mul,abs,pi,tau,sin,cos,polar,clamp,rng,times,noise,fb,lerp,pick,smooth} from './math.js'
import {Batch,K} from './geo.js'

const sq=x=>x*x
export function radius(theta){
  return 1+.065*sin(theta*3-.65)+.043*cos(theta*7+.15)+.03*sin(theta*12-.4)+.032*noise(cos(theta)*9,sin(theta)*9)
}
export function shore(a,d=0){
  let r=radius(a)
  return V((6.04*r+d)*cos(a),0,(3.38*r+d)*sin(a))
}
export function edge(x,z) {
  const a=x/6.04,b=z/3.38
  return radius(Math.atan2(b,a))-Math.sqrt(a*a+b*b)
}
export function height(x,z){
  const e=edge(x,z)
  const peak=1.59*smooth(1.14,.23,Math.sqrt(sq((x-.115)/2.05)+sq((z+1.15)/1.72)))
  const bank=.56*Math.exp(-sq((x+2.08)/2)-sq((z+.98)/1.58))
      +.34*Math.exp(-sq((x-2.64)/1.55)-sq((z+.22)/1.7))
  const rise=.32*smooth(-.04,.43,e)+.12*fb(1.61*x,1.61*z)+.042*fb(x*6,z*6)
  const soil=(rise+bank+peak)*smooth(-.045,.143,e)-.26*smooth(.032,-.065,e)
  return Math.min(1.918,soil)
}
export function stepAt(t){
  const a=t*1.237
  return V(1.012+1.198*sin(a),1.95-t*1.435,-.415+.471*t+1.974*(1-cos(a)))
}
export function pathAt(z){
  return -.72+.515*(3.06-z)+.15*sin((3.06-z)*3.47)
}
export function plantable(x,z){
  if((x-.235)**2+(z+1.13)**2<1.075 || (z>1.32 && abs(x-pathAt(z))<.39))return false
  if(x>.42&&x<2.74&&z>-.83&&z<1.75){
    for(let i=0;i<=11;i++){
      let p=stepAt(i/11)
      if(sq(x-p.x)+sq(z-p.z)<.187)return false
    }
  }
  return true
}

// Broken strata use a shared, perturbed ring profile. Each face carries both a
// smoothed and a plane normal so sunlight catches the freshly chipped facets.
const stonePal=[0x99958a,0x989993,0x888585,0xa5a29a,0x9a9791,0x838588,0xb3a993]
export function stone(g,x,y,z,w,h,d,angle=0,tilt=0,tint=pick(stonePal),square=0){
  const n=square?16:w>.21?15:8, off=rng(1,120),rough=square?.063:.173
  const profile=square?[[.78,-1],[.96,-.73],[1,.38],[.965,.78],[.864,.96],[.63,1],[.033,1]]
       :[[.38,-1],[.83,-.77],[1,-.28],[.966,.21],[.86,.54],[.66,.848],[.366,.992],[.036,1]]
  const c=rgb(tint,rng(.92,1.09)),rings=[],sd=cos(angle),cd=sin(angle)
  const side=rng(-.19,.19)
  const pow=(t,exp)=>Math.sign(t)*Math.pow(abs(t),exp)
  const table=Array.from({length:n},(_,i)=>1+rough*noise(i*.87,off))
  for(let j=0;j<profile.length;j++){
    let [r,l]=profile[j],row=[]
    for(let i=0;i<n;i++){
      let a=tau*(i+(square?.5:rng(-.19,.19)))/n
      let f=r*(table[i]+rough*rng(-.67,.67))
      let xx=pow(cos(a),square?.31:.755)*f
      let zz=pow(sin(a),square?.31:.755)*f
      let yy=l+rough*(square?.38:.65)*rng(-1,1)+tilt*xx+(square?0:side*zz)
      let dx=(xx+(square?0:.085*l))*w,dz=zz*d
      let p=V(x+dx*sd-dz*cd,y+yy*h,z+dz*sd+dx*cd)
      let ny=j===0?-1:clamp((profile[j-1][0]-(profile[j+1]?.[0]??0))/((profile[j+1]?.[1]??1)-profile[j-1][1]+.002),-7,7)
      let no=V((xx*sd-zz*cd)/w,ny/h,(zz*sd+xx*cd)/d).normalize()
      let color=mul(c,lerp(.71,1.07,(l+1)*.5)*rng(.967,1.035))
      row.push({p,no,color})
    }
    rings.push(row)
  }
  let face=V(),tmp=V(),nor=V()
  function tri(a,b,c){
    face.subVectors(b.p,a.p).cross(tmp.subVectors(c.p,a.p)).normalize()
    if(face.dot(a.no)+face.dot(b.no)+face.dot(c.no)<0)face.negate()
    const index=g.n
    for(let o of [a,b,c]){
      nor.copy(face).lerp(o.no,square?.16:.46).normalize()
      g.v(o.p,nor,o.color,square?K.stone:K.rock,off,0)
    }
    g.tri(index,index+1,index+2)
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    let a=rings[j-1][i],b=rings[j-1][(i+1)%n],c=rings[j][(i+1)%n],q=rings[j][i]
    if((i+j)%2){tri(a,q,c);tri(c,b,a)}
    else {tri(a,q,b);tri(b,q,c)}
    if(j===rings.length-1&&i>0&&i<n-1)tri(q,c,rings[j][0])
  }
}

export function landscape(add) {
  const floor=new Batch()
  floor.patch(238,143,(u,v)=>{
    let x=(u-.5)*14.7,z=(v-.5)*8.8
    return V(x,height(x,z),z)
  },(u,v,p)=>{
    let f=fb(.8*p.x,1.9*p.z)
    let c=mix(rgb(0x454627),rgb(0x879043),clamp(.51+f*.48))
    let path=p.z>1?1-smooth(.1,.54,abs(p.x-pathAt(p.z))+.12*fb(p.x*3,p.z*3)):0
    return mix(c,rgb(0xb0a28b),Math.max(path,.49*smooth(.1,0,p.y)))
  },K.soil,true)
  add(floor,'苔岸')
  const cl=new Batch()
  // Central cliff faces and long flat outcrops.
  const groups=[
    [.22,1.23,-1.12,1.28,.695,1.19,0,.05,0x888989],
    [-.49,1.09,-.34,.68,.74,.59,.1,.13],[-.39,1.53,.022,.56,.17,.472,-.06,.17],
    [-.57,.695,.14,.46,.56,.444,.33,.18],[.318,1.019,-.026,.55,.87,.508,.108,-.13],
    [.533,.713,.348,.39,.64,.37,.2,0],[.877,.901,.221,.25,.465,.269],
    [-1.446,1.208,-1.154,.875,.461,.875,-.2,.23],[-1.944,.743,-.845,.96,.594,.638,.2,.22],
    [1.157,1.143,-.936,.57,.68,.628,-.22,-.21],[1.402,.836,.249,.39,.624,.53,.46,-.19],
    [2.719,.42,-.765,.99,.516,.818,-.4,-.25],[3.234,.56,.299,.667,.411,.57,.22,-.22],
    [3.741,.361,.804,.655,.26,.725],[4.385,.265,.542,.69,.526,.608],
    [5.397,.237,.449,.674,.575,.675,.25,.07],[5.084,.113,1.041,.712,.341,.489,.12,.08],
    [4.05,.163,2.561,.579,.384,.494,.2,-.05],[3.714,.105,2.746,.413,.291,.412,.08,.05],
    [-2.76,.368,1.671,1.105,.323,.761,-.178,.189],[-2.812,.551,1.711,1.102,.269,.686,-.19,.375,0xaaa49f],
    [-2.935,.722,1.611,.976,.203,.639,-.162,.336,0xa9a29b],[-2.81,.598,1.946,.696,.136,.455,-.18,.27],
    [-3.546,.16,3.185,.814,.329,.453,-.291,.24],[-3.413,.332,3.132,.618,.205,.393,-.211,.768,0xa79f97],
    [-4.829,.417,.128,.91,.502,.77,.42,.27],[-5.671,.157,1.329,.568,.309,.419,-.47,-.19],
    [-3.396,.707,-.791,.74,.442,.49,-.426,.48],[-3.827,.495,-.318,.578,.573,.431,.1,.27],
    [.649,.244,2.37,.769,.379,.708,.08,.06],[.63,.534,2.431,.709,.16,.558,-.182,.22,0x96948b],
    [.103,.361,1.692,.465,.324,.433,.33,.19,0x918579],
    [1.844,.37,1.843,.493,.246,.436],[2.407,.338,1.72,.434,.269,.368]
  ]
  groups.forEach(row=>stone(cl,...row))
  // Sides and reverse face stay fully modelled when orbiting.
  times(35,i=>{
    let a=pi+i*pi/34+noise(i,1)*.05,p=shore(a,rng(-.553,-.07))
    stone(cl,p.x,.047,p.z,rng(.338,.79),rng(.259,.741),rng(.285,.665),a,rng(-.29,.29))
  })
  times(10,i=>{
    let p=polar(i*.33+pi,1.22).add(V(.28,0,-1.16))
    stone(cl,p.x,.742,p.z,.604,rng(.698,1.123),.668,rng(-1,1),rng(-.32,.33))
  })
  times(116,i=>{
    const p=shore(rng(0,tau),rng(-.32,.049)),r=rng(.036,.178)
    if(i%2||noise(p.x*2,p.z*2)>.03)stone(cl,p.x,Math.max(0,height(p.x,p.z))-.021,p.z,r*1.22,r*.736,r,rng(0,4))
  })
  times(79,i=>{
    let x=rng(-5.6,5.6),z=rng(-2.7,3.2)
    if(!plantable(x,z))return
    let y=height(x,z)
    if(y<.05||y>1.57)return
    let r=rng(.045,.237)
    stone(cl,x,y-.038,z,r*1.3,r*.88,r,rng(0,3))
  })
  add(cl,'层岩')
  const stair=new Batch()
  for(let i=0;i<=11;i++){
    let t=i/11,p=stepAt(t)
    let r=stepAt(t+.01).sub(p)
    let a=Math.atan2(-r.x,r.z)
    stone(stair,p.x,p.y-.171,p.z,.485,.167,.221,a,rng(-.046,.046),pick([0xb4a893,0xb4a68f,0xb2a48b,0xae9f8f]),1)
    stone(stair,p.x,p.y-.425,p.z,.46,.244,.246,a,0,0x776e67,1)
  }
  times(11,i=>{
    let z=3.075-i*.165,x=pathAt(z)+rng(-.109,.105),r=rng(.104,.176)
    stone(stair,x,height(x,z)+.023,z,r,r*.54,r*.881,.45,0,pick([0x89715f,0x98816e,0xab9783]),1)
  })
  add(stair,'石径')
}

// A small isosurface cut from a field of blended ellipsoids. True tunnels pass
// through the scholar's stone, including one across its narrow side.
export function scholarStone(add) {
  const geo=new Batch()
  const nx=32,ny=48,nz=24,dy=nx,dz=nx*ny,cell=.054
  const field=new Float32Array(nx*ny*nz)
  const blobs=[
    [-.012,.12,.0,.617,.507,.478],[-.114,.392,.047,.452,.451,.36],
    [.277,.737,-.002,.303,.643,.282],[.395,.921,-.017,.215,.272,.174],
    [-.237,.769,.016,.187,.56,.206],[-.259,1.203,.044,.213,.415,.249],
    [-.399,1.57,-.003,.2,.414,.198],[-.402,1.916,.003,.148,.17,.16],
    [.101,1.315,-.015,.392,.21,.209],[.166,1.585,.046,.218,.284,.183],
    [.029,1.856,.031,.142,.129,.121],[-.043,.732,.195,.301,.153,.227]
  ]
  const dist=(x,y,z)=>{
    let f=2
    for(let i=0;i<blobs.length;i++){
      let b=blobs[i]
      let d=(Math.sqrt(sq((x-b[0])/b[3])+sq((y-b[1])/b[4])+sq((z-b[2])/b[5]))-1)*Math.min(b[3],b[4],b[5])
      f=Math.min(f,d)-.034*sq(Math.max(0,1-abs(f-d)/.136))
    }
    const p=x+.11*z-.064*sin(y*6), q=y+.27*x
    f=Math.max(f,.15-Math.hypot(p+.014,(q-1.118)*1.17),.115-Math.hypot(x+.14-.223*z,(y-1.641)*1.24),.105-Math.hypot(z+.031,(y-.634)*.947))
    return f+.064*fb(6.57*x+2.64*z,6.36*y-4.81*z)+.045*noise(x*18.25+z*15,y*21-z*17)
  }
  const at=i=>V((i%nx-16)*cell,(Math.floor(i/nx)%ny-5)*cell,(Math.floor(i/dz)-12)*cell)
  for(let i=0;i<field.length;i++){let p=at(i);field[i]=dist(p.x,p.y,p.z)}
  const edges=new Map(),base=V(-4.784,.366,.295)
  const vertex=(i,j)=>{
    const key=Math.min(i,j)*field.length+Math.max(i,j)
    let q=edges.get(key)
    if(q!==undefined)return q
    const p=at(i).lerp(at(j),field[i]/(field[i]-field[j]))
    const {x,y,z}=p,r=.039
    let normal=V(dist(x+r,y,z)-dist(x-r,y,z),dist(x,y+r,z)-dist(x,y-r,z),dist(x,y,z+r)-dist(x,y,z-r)).normalize()
    let tint=mul(rgb(0x8b9095),1+.14*fb(x*9+z*7,y*9))
    q=geo.v(p.add(base),normal,tint,K.rock,0,0)
    edges.set(key,q)
    return q
  }
  const corners=[0,1,1+dy,dy,dz,dz+1,dz+1+dy,dz+dy]
  const tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]]
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    let idx=k*dz+j*dy+i
    if(!corners.some(c=>field[idx+c]<0)||!corners.some(c=>field[idx+c]>=0))continue
    for(let t of tets){
      let a=[],b=[]
      for(let c of t){let id=idx+corners[c];(field[id]<0?a:b).push(id)}
      if(!a.length||!b.length)continue
      if(a.length===3)[a,b]=[b,a]
      if(a.length===1)geo.tri(vertex(a[0],b[0]),vertex(a[0],b[1]),vertex(a[0],b[2]))
      else geo.quad(vertex(a[0],b[0]),vertex(a[0],b[1]),vertex(a[1],b[1]),vertex(a[1],b[0]))
    }
  }
  add(geo,'玲珑石')
}
