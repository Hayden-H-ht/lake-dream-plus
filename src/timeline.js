import {V,lerp,smooth,spline} from './math.js'
export const duration=90
export const names=['春','夏','秋','冬']
export function season(n){
  const weight=[0,0,0,0]
  weight[(n%4+4)%4]=1
  return weight
}
export function palette(t){
 const a=smooth(22.23,30.515,t),b=smooth(51.857,56.584,t)
 const c=smooth(65.298,70.364,t),d=smooth(83.35,88.861,t)
 return [1-a+d,a-b,b-c,c-d]
}

// Camera keys [seconds, magnification, yaw, pitch, height, X, Z].
// Wide establishing shots alternate with individual tactile scenes.
const original=[
 [0,1,0,.412,1.41,0,0],[2.45,1.024,.019,.417,1.43,-.115,-.044],
 [7.733,2.312,-.172,.222,2.153,-8.407,-.643],[9.484,2.368,-.215,.215,2.068,-8.531,-.731],
 [13.825,1.073,.183,.486,1.514,-.584,.119],
 [17.854,4.239,-.147,.378,.949,-1.127,1.987],[20.691,4.513,-.267,.318,.887,-1.225,2.105],
 [23.657,1.418,.236,.464,1.486,2.734,.685],
 [26.925,2.948,.143,.245,1.462,9.258,-.019],[28.44,2.891,.092,.236,1.402,9.106,.057],
 [31.3,1.887,.153,.269,.88,5.037,3.922],
 [34.556,1,.0,.412,1.41,0,0],
 [37.986,1.086,-.299,.436,1.64,.353,.056],
 [41.747,3.721,.167,.325,1.438,4.199,1.319],
 [43.847,3.672,.106,.357,1.218,4.287,1.738],
 [46.392,3.527,-.019,.404,1.049,4.192,1.942],
 [50.273,1.052,-.177,.449,1.426,0,0],[53.991,1.018,.068,.391,1.351,0,0],
 [56.894,2.422,.139,.481,.613,.046,5.327],
 [60.141,2.65,.061,.512,.509,.017,5.251],
 [64.562,1.024,-.039,.417,1.414,-.06,.021],
 [66.16,1.028,-.042,.422,1.426,-.076,.034],
 [71.999,1,0,.412,1.41,0,0]
]
const keys=[
  ...original.filter(k=>k[0]<10),
  [13.217,.84,-1.574,.501,1.44,-.356,-.468],
  [17.078,3.364,-2.964,.284,1.27,-.169,-3.672],
  [19.035,3.778,-3.184,.25,1.178,-.229,-3.713],
  [22.326,3.573,-3.29,.247,1.151,3.621,-3.506],
  [24.137,3.381,-3.133,.29,1.188,3.526,-3.442],
  [27.947,.794,-1.5*Math.PI,.529,1.417,.326,-.436],
  ...original.filter(k=>k[0]>10).map(k=>[k[0]+18,k[1],k[2]-2*Math.PI,...k.slice(3)])
]
// A tall screen has room for a diagonal chain of three islands. Compute
// this framing only for authored views so an orbit or pinch keeps its axis.
export function frameFor(cam,aspect=16/9){
  const factor=smooth(1.132,.59,aspect)
  if(factor<=0)return {...cam}
  let wide=smooth(2.512,1.088,cam.zoom)
  let turn=1.144*factor*wide
  let desired=1+factor*(.548+.151*(1-wide))
  const limit=26.22/(24.167*Math.cos(turn)+4.91*Math.sin(turn)+2.05)
  let magnify=lerp(desired,Math.min(desired,limit),wide)
  return {...cam,yaw:cam.yaw*(1-.886*wide*factor)+turn,
    zoom:cam.zoom*magnify,angle:cam.angle+.362*factor*wide,
    level:cam.level+.292*factor*wide}
}
export function viewAt(t,aspect=16/9) {
 const [zoom,yaw,angle,level,x,z]=[1,2,3,4,5,6].map(k=>spline(keys,t,k))
 // Fade the portrait angle adjustment during the continuous orbit.
 const turn=-Math.PI*2
 const spin=smooth(9.481,11.65,t)*smooth(31.781,29.262,t)
 const frame=frameFor({yaw:t>27.947?yaw-turn:yaw,angle,zoom,level,x,z},aspect)
 frame.yaw=lerp(frame.yaw+(t>27.947?turn:0),yaw,spin)
 frame.angle=lerp(frame.angle,angle+.113*smooth(1.2,.7,aspect),spin)
 return frame
}
const coreEvents=[
 [1.281,'feed',-4.773,4.731],[1.281,'ring',-4.773,4.731,1.562],[1.511,'ring',-4.773,4.731,.691],
 [7.19,'bell'],[9.82,'ring',-6.323,1.472,1.261],
 [14.35,'skip',-1.734,5.326,.978,-.27],
 [14.23,'lotus',5],[17.113,'brush',-1.28,.817,2.132],
 [17.269,'gather',-1.349,.772,2.054],
 [22.15,'dusk',1],[24.925,'open'],
 [25.847,'light',6.053,3.235],[26.871,'light',6.113,4.064],
 [27.176,'boat'],[28.063,'light',8.85,4.315],[29.657,'light',5.633,4.637],
 [30.766,'light',4.749,5.159],[31.292,'light',2.438,5.552],
 [32.925,'bell'],[34.308,'dusk',0],[36.484,'open'],
 [41.924,'drop',4.849,1.938,5],[44.128,'drop',3.485,1.416,7],
 [56.515,'toss',-1.895,5.859,1.133,1,-.249],[57.806,'toss',1.971,5.058,1.264,-1,.173],
 [59.17,'toss',.152,6.927,1.141,.21,-1],[61.035,'dusk',1],[62.271,'bell'],
 [65.429,'dusk',0],[69.033,'ring',2.382,4.783,1.257]
]
export const events=[
 ...coreEvents.map(([t,...v])=>[t>10?t+18:t,...v]),
 [14.47,'weather',1],[17.62,'mill'],[18.981,'mill'],[21.848,'gate'],
 [23.142,'weather',0],[29.416,'gate'],
 [73.952,'man',.246,4.591],[77.362,'weather',1],[80.766,'weather',0]
].sort((a,b)=>a[0]-b[0])
export function beginFilm(lake){
 for(const ring of lake.rings)ring.z=-100
 lake.ri=0
 lake.actions.startTour(palette,events)
 lake.u.touch.value.set(0,0,0,0)
 lake.u.lantern.value=0
 lake.u.jewel.value=0
}
export function filmEffects(lake,t){
 const u=lake.u
 const at=t>=62.128?62.128:t>=59.924?59.924:2.26
 u.shake.value=.79*smooth(at,at+.216,t)*smooth(at+1.62,at+.243,t)
 if(t<34.324)u.burst.value.set(-1.959,3.383,-.911,2.26)
 else if(t<58.046)u.burst.value.set(-1.345,.782,2.092,35.31)
 else u.burst.value.set(4.316,1.742,1.619,at)
 u.burstKind.value=t>34.324&&t<58.046?1:0
 u.lantern.value=.821*smooth(4.17,5.34,t)*smooth(12.465,10.714,t)
}
