import {T,V,up,forward,right,pi,tau,cos,sin,abs,sqrt,times,clamp,rng,pick,randFactory,unit,rgb,mix,mul,noise,fb,smooth,lerp,polar} from './math.js'
import {K,Batch} from './geo.js'
import {buildLotus,bindLotus,bindStems} from './blooms.js'
import {height,plantable,edge,pathAt,shore} from './land.js'

const twigs=rgb(0x392820),bark=rgb(0x45342b),treeBark=rgb(0x47372f)
const palette=[0x728c35,0x83a644,0x526d26,0x5a852c,0x6b8c32,0x73943b,0x637e32]
function bend(g,a,b,r1,r2,col,div=5,random=.15,k=K.twig) {
  let delta=b.clone().sub(a)
  const len=delta.length()
  const p=unit().multiplyScalar(len*random*.64)
  let pts=[],rs=[]
  for(let i=0;i<=div;i++){
    let t=i/div
    let q=a.clone().addScaledVector(delta,t)
    if(i>0&&i<div)q.addScaledVector(p,sin(pi*t)).addScaledVector(unit(),len*random*.272)
    pts.push(q);rs.push(lerp(r1,r2,t))
  }
  g.tube(pts,rs,col,k,r1>.031?7:4,false,r1>.036?.11:0)
  return pts
}

// The folded centre vein catches light from a different direction on each half.
export function leaf(g,p,az,pitch,len,width,c,k=K.leaf,roll=rng(-.89,.89),id=rng(),bend=.11) {
  const f=polar(az,cos(pitch),sin(pitch)), side=polar(az+pi/2).applyAxisAngle(f,roll)
  const normal=side.clone().cross(f).normalize(),v=V()
  let d=g.n,tmp=V()
  const put=(t,w,h,light,tilt=0)=>{
    v.copy(p).addScaledVector(f,len*t).addScaledVector(side,w*width).addScaledVector(normal,h*len)
    tmp.copy(normal).addScaledVector(side,tilt).addScaledVector(f,(t-.5)*.43).normalize()
    g.v(v,tmp,mul(c,light),k,id,t)
  }
  put(0,0,0,.62)
  put(.44,-.5,bend*.57,.87,-.44)
  put(.524,0,bend,1.075)
  put(.455,.5,bend*.55,.83,.48)
  put(1,0,-bend*.35,1.1)
  g.tri(d,d+1,d+2);g.tri(d,d+2,d+3)
  g.tri(d+2,d+1,d+4);g.tri(d+3,d+2,d+4)
}

function fan(wood,canopy,anchor,center,size,density,light=1,scale=1){
  const az=Math.atan2(center.z-anchor.z,center.x-anchor.x)
  const main=bend(wood,anchor,center,.013*scale,.0032*scale,twigs,4,.152)
  const count=Math.floor(5+size.x*density)
  const baseColor=rgb(pick(palette),light*rng(.826,1.128))
  times(count,i=>{
    const a=az+2.399962*i+rng(-.26,.26),radius=Math.sqrt((i+.24)/count),dy=rng(-.47,.93)
    const end=center.clone().add(V(size.x*cos(a)*radius,size.y*(.61*(1-radius)+dy),size.z*sin(a)*radius))
    const start=main[pick([2,3,3,4])]
    const pts=bend(wood,start,end,.0055*scale,.0018*scale,twigs,3,.115)
    const c=mul(baseColor,(.836+.26*dy)*rng(.922,1.143))
    const orientation=Math.atan2(end.z-start.z,end.x-start.x)
    // Short leafy fans open out at the woody tips.
    for(let j=0;j<3;j++){
      let from=pts[2].clone().lerp(end,j*.5)
      let dir=orientation+(j===0?-1.18:j===1?.899:0)+rng(-.61,.61)
      let sprig=from.clone().add(polar(dir,rng(.062,.15)*scale,rng(.047,.15)*scale))
      wood.line(from,sprig,.00285*scale,twigs,K.twig,3,.001)
      for(let l=0;l<6;l++){
        let pos=from.clone().lerp(sprig,.2+.16*l)
        let angle=dir+(l===5?0:(l%2?1:-1)*rng(.605,1.625))
        let len=rng(.072,.155)*scale
        let col=mul(c,rng(.796,1.26)*(1+l*.032))
        leaf(canopy,pos,angle,rng(-.36,.847),len,len*rng(.29,.587),col)
      }
    }
  })
}

function trunk(g,data,r,c,sides=18,subdiv=17,k=K.wood){
  let pts=data.map(row=>V(...row))
  let curve=g.curve(pts,r,c,k,sides,subdiv,.111)
  if(sides<12)return
  // Secondary ridges follow the grain instead of lying flat on the trunk.
  times(9,i=>{
    let a=tau*i/9+rng(-.3,.3)
    let rs=[]
    let vs=curve.map((p,j)=>{
      let t=j/(curve.length-1)
      let u=t*(r.length-1)
      let radius=lerp(r[Math.floor(u)],r[Math.ceil(u)],u%1)
      let d=curve[Math.min(j+1,curve.length-1)].clone().sub(curve[Math.max(j-1,0)]).normalize()
      let axis=d.clone().cross(forward).normalize()
      axis.applyAxisAngle(d,a+t*1.9+.16*sin(t*9+i))
      rs.push(radius*rng(.055,.144))
      return p.clone().addScaledVector(axis,radius*.947)
    })
    g.tube(vs,rs,mul(c,rng(.613,1.212)),k,5)
  })
}
export function oldTree(add) {
 const log=new Batch(), wood=new Batch(), canopy=new Batch()
 const trunkBase=V(-1.41,1.492,-1.304)
 trunk(log,[[-1.546,1.14,-1.334],[-1.32,1.72,-1.29],[-.969,2.401,-1.324],[-.923,2.789,-1.37],[-1.22,3.071,-1.442],[-1.613,3.41,-1.617],[-1.51,3.982,-1.747],[-1.38,4.471,-1.912],[-1.61,4.925,-1.95]],[.331,.293,.222,.215,.201,.149,.106,.072,.034],treeBark,27,39)
 trunk(log,[[-1.242,3.031,-1.442],[-1.807,3.242,-1.438],[-2.309,3.271,-1.302],[-2.869,3.182,-1.183],[-3.411,3.141,-1.06],[-3.842,3.023,-1.037]],[.184,.135,.099,.065,.031,.008],treeBark,13,20)
 trunk(log,[[-1.01,2.174,-1.322],[-1.242,2.31,-1.35],[-1.441,2.758,-1.32],[-1.825,3.199,-1.167],[-2.193,3.567,-.795]],[.092,.074,.058,.045,.014],bark,11,16)
 trunk(log,[[-1.17,2.966,-1.516],[-1.01,3.426,-1.856],[-.876,3.973,-1.996],[-.433,4.328,-2.162],[.05,4.543,-2.259]],[.15,.114,.076,.056,.012],bark,13,16)
 trunk(log,[[-1.581,3.648,-1.669],[-1.865,3.885,-1.528],[-2.257,4.005,-1.297],[-2.697,4.187,-1.142],[-2.956,4.296,-1.038]],[.112,.084,.047,.026,.011],bark,10,17)
 trunk(log,[[-2.257,3.271,-1.302],[-2.562,3.518,-1.21],[-2.972,3.631,-1.247],[-3.438,3.803,-1.34]],[.074,.058,.024,.011],bark,9,11)
 trunk(log,[[-1.53,3.873,-1.7],[-1.114,4.092,-1.33],[-.943,4.362,-1.064],[-.615,4.525,-.945]],[.092,.07,.041,.009],treeBark,10,15)
 times(11,i=>{
   let a=i*2.4,l=rng(.47,.963)
   let end=trunkBase.clone().add(polar(a,l))
   end.y=height(end.x,end.z)-.091
   let mid=trunkBase.clone().lerp(end,.5)
   mid.y=Math.max(mid.y+.05,height(mid.x,mid.z)+.04)
   log.curve([trunkBase.clone().addScaledVector(up,.343),mid,end],[.122,.062,.014],treeBark,K.wood,9,8,.13)
 })
 const groups=[
   [-1.55,3.62,-1.67,-1.58,3.71,-.831,.385,.207,.346,.949],
   [-1.54,3.84,-1.7,-1.384,3.973,-1.052,.361,.215,.427,.955],
   [-1.3,4.2,-1.85,-1.123,4.17,-1.725,.437,.208,.442,1.061],
   [-1.71,4.46,-1.5,-1.645,4.465,-1.132,.439,.185,.464,.978],
   [-1.58,4.671,-1.921,-1.189,4.622,-2.065,.452,.217,.465,1.124],
   [-2.369,3.363,-1.26,-2.58,3.219,-.742,.488,.182,.421,.822],
   [-2.567,3.585,-1.31,-2.828,3.722,-.891,.401,.204,.463,.96],
   [-2.73,3.35,-1.24,-3.163,3.286,-.924,.489,.175,.435,.822],
   [-1.66,4.511,-1.686,-2.108,4.573,-1.118,.443,.186,.431,1.0],
   [-.612,4.174,-2.096,-.74,4.213,-1.424,.444,.21,.321,.984],
   [-3.41,3.141,-1.06,-3.801,2.993,-.81,.356,.164,.432,.837],
   [-3.41,3.141,-1.06,-3.585,3.262,-1.341,.419,.173,.395,.844],
   [-2.869,3.182,-1.183,-3.142,3.311,-.533,.467,.175,.413,.82],
   [-2.562,3.518,-1.21,-2.701,3.529,-1.285,.486,.23,.445,.91],
   [-2.309,3.271,-1.302,-2.198,3.404,-.805,.448,.17,.453,.815],
   [-3.24,3.77,-1.342,-3.389,3.643,-1.553,.473,.177,.533,.913],
   [-2.972,3.631,-1.247,-3.066,3.922,-1.288,.465,.214,.42,.96],
   [-2.193,3.567,-.795,-2.21,3.774,-.668,.446,.216,.405,.906],
   [-2.257,4.005,-1.297,-2.305,4.197,-1.325,.568,.206,.46,.935],
   [-2.697,4.187,-1.142,-2.937,4.319,-1.076,.458,.17,.38,1.019],
   [-1.865,3.885,-1.528,-2.381,4.328,-1.929,.523,.225,.446,1.057],
   [-1.51,3.982,-1.747,-1.702,4.199,-1.197,.488,.196,.5,.927],
   [-1.38,4.471,-1.912,-1.983,4.703,-1.593,.487,.178,.412,1.018],
   [-1.61,4.925,-1.95,-1.808,4.912,-1.936,.515,.19,.483,1.182],
   [-1.61,4.925,-1.95,-1.22,4.974,-1.837,.478,.214,.51,1.079],
   [-1.38,4.471,-1.912,-.935,4.706,-1.382,.541,.217,.461,1.019],
   [-.433,4.328,-2.162,-.46,4.563,-2.021,.568,.21,.495,1.171],
   [-.876,3.973,-1.996,-.599,4.084,-2.116,.447,.22,.409,1.132],
   [-.615,4.525,-.945,-.613,4.364,-.992,.417,.19,.362,1.064],
   [-1.38,4.471,-1.912,-1.453,4.502,-2.432,.576,.158,.437,.927],
   [-1.581,3.648,-1.669,-1.906,3.891,-2.361,.592,.211,.519,.856]
 ]
 for(const [x,y,z,cx,cy,cz,w,h,d,s] of groups)fan(wood,canopy,V(x,y,z),V(cx,cy,cz),V(w,h,d),31,s)
 for(let b of [add(log,'虬枝'),add(wood,'松枝'),add(canopy,'松冠')]){b.scale.y=.967;b.position.y=.046}
}

export function littleTree(wood,leaves,x,y,z,h,w,lean,seed,strong=1,ends=null){
  const foot=V(x,y-.064,z),c=mul(twigs,rng(.918,1.23))
  const core=foot.clone().add(V(lean*.31,.265*h,-.015))
  let crown=foot.clone().add(V(lean*.77,.667*h,-.08))
  const bends=wood.curve([foot,core,crown],[h*.032,h*.023,h*.014],c,K.wood,8,6,.14)
  const count=Math.ceil(6+w*5)
  times(count,i=>{
     let a=i*2.4+seed, q=Math.sqrt((i+.08)/count)
     let loss=q*rng(.15,.52)
     const tip=foot.clone().add(V(lean+cos(a)*q*w,h*(.99-loss),q*w*sin(a)*.82))
     if(ends)ends.push(tip.clone())
     let stem=bends[clamp(Math.round((1-q)*5+1),1,6)]
     let mid=stem.clone().lerp(tip,.526)
     mid.y-=h*rng(.032,.093)
     mid.x+=rng(-.059,.083)*w
     const pts=bend(wood,stem,mid,h*.014,.0095,c,4,.171)
     let r=clamp(w*.418+.052,.16,.386)
     fan(wood,leaves,mid,tip,V(r,.724*r,r*.961),15,strong*(1.04-.3*loss),rng(.718,1.013))
  })
}
export function shrubs(add,ends=[]){
  const wood=new Batch(),leaves=new Batch()
  littleTree(wood,leaves,4.185,.335,1.21,2.35,.784,.296,1.563,1.016,ends)
  littleTree(wood,leaves,3.686,.441,1.33,1.581,.603,-.106,.41,.881,ends)
  littleTree(wood,leaves,1.924,.657,-.585,1.713,.421,-.062,3.216,1.149)
  littleTree(wood,leaves,2.469,.531,-.12,1.029,.546,.237,3.12,.882)
  littleTree(wood,leaves,3.167,.511,-.616,1.342,.491,.194,1.34,1.05)
  littleTree(wood,leaves,-3.064,.703,.265,1.575,.507,-.446,1.33,1.067)
  littleTree(wood,leaves,-3.697,.455,.631,1.127,.451,.147,3.45,.911)
  littleTree(wood,leaves,-2.38,.488,.479,1.284,.517,.229,4.264,.791)
  littleTree(wood,leaves,-1.237,.71,.096,1.253,.362,-.22,.424,.837)
  littleTree(wood,leaves,-2.148,.593,-2.26,1.161,.639,-.235,.255,1.011)
  littleTree(wood,leaves,2.43,.468,-2.091,.98,.624,.135,3.893,1.02)
  littleTree(wood,leaves,-4.027,.31,-1.551,.852,.58,.091,4.5,.826)
  for(let [x,y,z,w] of [[-.83,1.32,-.123,.32],[.813,1.276,.263,.201],[1.637,.876,-.392,.266],[-1.4,.736,.87,.273],[-4.58,.349,1.056,.322],[-5.472,.382,.641,.33],[4.881,.412,1.475,.285],[5.44,.606,.511,.258],[2.825,.329,1.948,.317],[1.571,.31,2.329,.22],[-1.956,.494,1.891,.256],[-.136,.513,.875,.23],[3.024,.444,-1.518,.274],[.537,1.273,-2.121,.257],[-3.903,.632,-.16,.28]]){
    let p=V(x,y,z)
    times(5,i=>{
      let tip=p.clone().add(polar(i*2.4,w*rng(.2,1.),w*rng(.72,1.49)))
      let b=p.clone().addScaledVector(up,-.184)
      bend(wood,b,tip,.011,.004,twigs,3)
      fan(wood,leaves,tip.clone().lerp(b,.285),tip,V(w*.857,w*.528,w*.865),12,rng(.76,1.036),.784)
    })
  }
  add(wood,'山木')
  add(leaves,'疏林')
}
function flower(b,p,scale,hot,light){
  const first=b.n
  let stem=rgb(0x62813a),tilt=rng(-.36,.36),id=rng()
  let tip=p.clone().add(V(tilt*scale,scale,rng(-.254,.302)*scale))
  const mid=p.clone().lerp(tip,.554)
  mid.x-=tilt*.027
  b.tube([p,mid,tip],[.004,.0035,.0029],stem,K.stalk,4)
  for(let k=first;k<b.n;k++)b.data[k*12+10]=id
  const s=clamp(scale*.093,.018,.051)
  let white=hot?rgb(pick([0xff7897,0xed8b90,0xf0798a,0xf498a4,0xff9c85])):rgb(pick([0xfff4e6,0xe6e2ce,0xfcddf1]))
  let tint=mul(white,light)
  let n=V(tilt,1,rng(-.282,.746)).normalize()
  times(6,i=>{
    let a=i*tau/6
    let ux=polar(a,s),uz=polar(a+pi/2,s*.51)
    let base=b.n
    let c=mul(tint,rng(.925,1.094))
    b.v(tip,n,mul(c,.667),K.petal,id,.36)
    b.v(tip.clone().addScaledVector(ux,.673).add(uz).addScaledVector(n,s*.24),n,c,K.petal,id,.867)
    b.v(tip.clone().add(ux).addScaledVector(n,s*rng(.23,.65)),n,c,K.petal,id,1)
    b.v(tip.clone().addScaledVector(ux,.673).sub(uz).addScaledVector(n,s*.24),n,c,K.petal,id,.86)
    b.quad(base,base+1,base+2,base+3)
  })
  const center=b.n
  b.ell(tip.clone().addScaledVector(n,.008),s*.278,rgb(0xffba38),K.petal,6,4)
  for(let k=center;k<b.n;k++){
    b.data[k*12+10]=id;b.data[k*12+11]=.758
  }
  return {tip,root:p,first,end:b.n,key:id,size:s}
}

function tuft(g,p,h,w,angle,c){
 const u=polar(angle),v=polar(angle+pi/2,w*.5),bend=h*rng(.126,.841),id=rng()
 let n=V(-u.x,rng(.17,.72),-u.z).normalize()
 let mid=p.clone().addScaledVector(u,bend*.217).addScaledVector(up,h*.563)
 let end=p.clone().addScaledVector(u,bend).addScaledVector(up,h)
 let a=g.v(p.clone().sub(v),n,c,K.grass,id,0)
 g.v(p.clone().add(v),n,c,K.grass,id,0)
 n.y+=.31;n.normalize()
 g.v(mid.clone().addScaledVector(v,.66),n,c,K.grass,id,.58)
 g.v(mid.clone().addScaledVector(v,-.66),n,c,K.grass,id,.58)
 g.v(end,n,mul(c,1.17),K.grass,id,1)
 g.quad(a,a+1,a+2,a+3);g.tri(a+2,a+3,a+4)
}
export function meadow(add,sparse=false){
 const blades=new Batch(), plants=new Batch(),buds=new Batch(),stems=[]
 const meadowColors=[0x697822,0x755f23,0x6b8129,0x748c35,0x8d982d,0x748234,0x97922f,0x667429,0x566927]
 const patches=[[-1.441,1.225,.866,58],[2.814,2.242,.827,52],[-4.893,1.54,.66,19],[.334,1.124,.467,20],[-.919,2.051,.521,28],[4.783,.242,.571,13],[-2.19,-1.767,.726,31],[1.556,-2.3,.659,31]]
 for(let [cx,cz,r,count] of patches){
   times(count,i=>{
     let a=rng(0,tau),d=rng(.09,r)
     let x=cx+d*cos(a),z=cz+d*sin(a),y=height(x,z)
     if(y<.034||!plantable(x,z))return
     stems.push(flower(buds,V(x,y-.025,z),rng(.224,.492),rng()<.642,rng(.876,1.148)))
   })
 }
 times(1089,i=>{
    let x=rng(-5.984,5.983),z=rng(-3.41,3.311),y=height(x,z)
    if(y<.031 || !plantable(x,z)||y>1.63||noise(x*1.73,z*1.527)<-.073)return
    let pos=V(x,y-.032,z),s=rng(.074,.244),a=rng(0,tau)
    const tint=rgb(pick(palette),rng(.72,1.22))
    times(8,j=>{
      leaf(plants,pos,a+j*2.4,rng(.21,1.41),s*rng(.81,1.639),s*rng(.273,.691),mul(tint,rng(.727,1.216)),K.fern,rng(-.35,.35),rng(),.16)
    })
 })
 times(6330,i=>{
    let x=rng(-6.24,6.24),z=rng(-3.587,3.574)
    let y=height(x,z)
    if(y<.005||!plantable(x,z)||y>1.65)return
    let f=.93+.417*fb(x*1.83,z*1.8)
    let h=rng(.067,.231)*f,tint=rgb(pick(meadowColors),rng(.724,1.263))
    let a=rng(0,tau)
    times(11,j=>{
      let q=a+j*2.4
      let p=V(x,y-.035,z).add(polar(q,rng(0,.079)))
      let tone=mul(tint,rng(.742,1.233))
      if(!sparse||j%2===0)tuft(blades,p,h*rng(.772,1.394),rng(.009,.028),q,tone)
    })
 })
 // Fine tendrils on the cliff over the spring.
 for(let [x,y,z,dy] of [[.225,1.831,.088,1.096],[.455,1.735,.332,.911],[.627,1.645,.294,.923],[-.376,1.747,.221,.43],[-4.88,1.071,.641,.571],[3.74,.849,.775,.558],[-3.376,.834,1.885,.345]]){
   for(let j=0;j<3;j++){
     let dz=rng(-.053,.053),dx=rng(-.09,.09)
     const points=[]
     times(13,i=>{
       let p=V(x+dx+.065*sin(i*.556+j*3.3),y-dy*i/13,z+.19*sin(i/13*1.571)+dz)
       points.push(p)
       leaf(plants,p,i*2.4,rng(-1.28,-.1),rng(.077,.151),rng(.043,.09),rgb(pick(palette),rng(.836,1.259)),K.fern)
     })
     plants.tube(points,.006,rgb(0x455632),K.twig,4)
   }
 }
 add(blades,'芳草')
 add(plants,'薜荔')
 bindStems(add(buds,'花径'),stems)
 return stems
}

function pad(g,p,r,az,key){
  let c=rgb(pick([0x657d29,0x789133,0x62772c,0x516f26,0x829733,0x718929]),rng(.715,1.104))
  let rise=r*.096
  g.patch(22,3,(u,t)=>{
    let a=az+u*(tau-.36)
    let r1=r*(.962+.042*sin(a*7.1)+.062*cos(a*3.1))
    return p.clone().add(polar(a,r1*(t+.007),t*t*rise*(.652+.378*cos(a*3)+.48*sin(a*5.1))))
  },(u,t)=>mul(c,.72+t*.293+.045*cos(u*11*tau)),K.pad,false,null,(u,t)=>[key,t])
}
export function waterGarden(add) {
  const pads=new Batch(),flowering=new Batch(), blooms=[]
  const samples=[]
  function hit(p,r){
    return samples.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<((r+q.r)*.657)**2)
  }
  function addPad(p,r,key){
    samples.push({x:p.x,z:p.z,r})
    pad(pads,p,r,rng(0,tau),key)
  }
  let locations=[[-6.105,1.572],[-5.585,2.25],[-5.282,2.709],[-4.864,2.932],[-4.366,3.204],
    [-2.125,4.187],[-.953,3.415],[.225,3.721],[1.471,3.786],[2.19,4.102],[2.492,4.326],
    [3.273,3.98],[3.784,4.303],[5.592,2.024],[6.196,.463],[4.222,-2.981],[2.843,-3.435],[-.885,-3.644],[-4.26,-2.852],[-5.584,-2.088]]
  locations.forEach(([x,z],idx)=>{
    let p=V(x,rng(.015,.036),z)
    let key=idx===5?.996:rng(.11,.927)
    let size=(idx%4===2?.114:rng(.061,.091))
    if(edge(x,z)>-.012)p.multiplyScalar(1.084)
    addPad(p,.107+size*.561,key)
    p.y+=.023
    blooms.push(buildLotus(flowering,p,size,key,idx<5||idx%3===1))
    for(let i=0;i<11;i++){
      let q=p.clone().add(polar(i*2.4,rng(.154,.493)))
      q.y=rng(.008,.026)
      let r=rng(.052,.172)
      if(!hit(q,r)&&edge(q.x,q.z)<.01)addPad(q,r,rng())
    }
  })
  times(738,i=>{
    let a=rng(0,tau)
    const band=clamp(.76+.372*sin(5*a+2.36)+.24*cos(a*17.23),.11,1.34)
    let p=shore(a,rng(-.09,band))
    let r=rng(.035,.185)
    p.y=rng(.011,.026)
    if(!hit(p,r))addPad(p,r,rng())
  })
  add(pads,'浮萍')
  return bindLotus(add(flowering,'睡莲'),blooms)
}
export function understory(add) {
  const g=new Batch()
  // Low, wider leaves hide seams between the strata. Plants in each crevice
  // share a root and grow towards the light.
  const zones=[
    [-5.57,.52,.33,.38],[-4.01,.42,1.268,.52],[-3.878,.854,1.96,.34],
    [-4.897,.312,1.912,.35],[-2.342,.382,2.372,.421],[-1.958,.439,1.422,.45],
    [-1.675,.28,2.183,.384],[-1.536,.153,2.783,.344],[-1.464,1.608,-.797,.367],
    [-.899,1.445,-.019,.306],[-.235,.655,.648,.327],[.332,1.59,.457,.211],[.695,1.339,.63,.246],
    [.971,.871,.662,.353],[1.375,.51,1.39,.366],[1.294,.284,2.144,.461],[2.631,.366,1.718,.381],
    [2.744,.562,.927,.448],[3.555,.381,1.687,.364],[3.97,.409,1.797,.528],
    [4.623,.349,1.88,.384],[4.523,.409,.782,.436],[5.022,.409,1.082,.465],[5.816,.333,-.28,.364],
    [5.32,.51,-.281,.41],[3.651,.722,-1.079,.484],[2.746,.547,-1.647,.32],
    [2.044,.514,-2.318,.393],[-.251,1.024,-2.53,.372],[-2.012,.83,-1.99,.406],[-3.038,.578,-1.93,.458],
    [-4.227,.469,-1.082,.418],[-4.971,.46,-.804,.372]
  ]
  for(let [x,y,z,r] of zones){
    times(16,j=>{
      let pos=polar(2.4*j,rng(.02,r),rng(-.114,.027)).add(V(x,y,z))
      let cr=rgb(pick(palette),rng(.72,1.112))
      let l=rng(.129,.305)
      let a=rng(0,tau)
      times(7,k=>leaf(g,pos,a+k*2.4,rng(.38,1.553),l*rng(.67,1.334),l*rng(.255,.481),mul(cr,rng(.651,1.321)),K.fern,rng(-.5,.5),rng(),.173))
    })
  }
  add(g,'石隙')
}

// Out-of-focus trees frame the low edge of the composition in a separate
// optical layer. They have depth, individual leaves and parallax with orbit.
export function foreground(lake){
  const group=new T.Group()
  lake.close.add(group)
  const wings=[]
  for(const sign of [-1,1]){
    const b=new Batch()
    for(let i=0;i<42;i++){
      const t=(i%21)/20
      const offset=(i>20?-1.041:0)+(sign>0?.24:0)
      const center=V(t*(sign>0?6.52:5.85),1.48-2.165*t+.16*sin(16*t)+offset+rng(-.25,.228),rng(-.68,.733))
      const base=rgb(pick([0x315724,0x33551a,0x507b2a,0x50892e,0x376c22,0x48722e]),rng(.64,1.119))
      times(150,j=>{
        let u=unit().multiplyScalar(rng(.045,.912)).multiply(V(1,.778,.728))
        let p=center.clone().add(u)
        const r=rng(.181,.481)
        let c=mul(base,rng(.466,1.326)*(.99+.44*u.y))
        leaf(b,p,rng(0,tau),rng(-.54,1.185),r,r*rng(.41,.71),c,K.leaf)
      })
    }
    const mesh=b.mesh(lake.solid,'近枝')
    mesh.scale.x=-sign
    wings.push(mesh);group.add(mesh)
  }
  lake.dynamic.push((time,cam,col)=>{
    group.quaternion.copy(lake.camera.quaternion)
    group.position.set(0,0,0).addScaledVector(lake.u.eye.value,20.75)
    group.position.add(V(cam.x,cam.level,cam.z))
    group.scale.setScalar(lake.u.span.value/10.8)
    const y=(cam.angle-.36)*3.742+(cam.zoom-1)*1.93+(1-smooth(.5,1.35,lake.ratio))*.588
    wings.forEach((wing,i)=>{
      const aspect=lake.ratio*5.4
      let narrow=clamp(lake.ratio/1.777,.324,1.408)
      wing.scale.x=(1-i*2)*narrow
      wing.position.x=(2*i-1)*(aspect+.36)+.463*sin(cam.yaw+.37*i)+.089*sin(time*.53)
      wing.position.y=-5.4-y+.142*sin(cam.yaw*3+i)+.047*sin(time*.65)
      wing.rotation.y=.29*sin(cam.yaw*1.17+i)
    })
    lake.u.nearAlpha.value=clamp(1-col[3]*.769)*smooth(1.65,1.14,cam.zoom)*smooth(1.07,.705,cam.angle)
  })
}
