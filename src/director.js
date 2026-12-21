import {V,pi,clamp,lerp,smooth,sin,cos} from './math.js'
import {duration,frameFor,viewAt,palette,season,beginFilm,filmEffects} from './timeline.js'
import {home} from './engine.js'
const nearest=(a,b)=>a+Math.atan2(sin(b-a),cos(b-a))
const interpolate=(a,b,f)=>Object.fromEntries(Object.keys(a).map(k=>[k,lerp(a[k],b[k],f)]))
export const dominant=c=>c.indexOf(Math.max(...c))

// Named viewpoints also serve as keyboard and touch-friendly destinations.
export const spots={
  mill:{yaw:3.244,angle:.269,level:1.17,x:-.237,z:-3.54,zoom:4.04},
  gate:{yaw:3.047,angle:.255,level:1.246,x:3.783,z:-3.494,zoom:3.876},
  tower:{yaw:-.211,angle:.22,level:2.315,x:-9.145,z:-.85,zoom:2.139},
  bridge:{yaw:.166,angle:.229,level:1.112,x:-6.617,z:-.334,zoom:3.326},
  bell:{yaw:-.054,angle:.148,level:1.298,x:-9.447,z:-.89,zoom:4.669},
  hall:{yaw:.174,angle:.24,level:1.57,x:9.33,z:-.25,zoom:3.054},
  tea:{yaw:.018,angle:.16,level:1.337,x:9.478,z:.062,zoom:6.232},
  boat:{yaw:.11,angle:.301,level:.748,x:7.421,z:3.49,zoom:3.592},
  kiosk:{yaw:.133,angle:.29,level:2.687,x:.122,z:-.96,zoom:3.076},
  orchard:{yaw:.142,angle:.334,level:1.272,x:4.191,z:1.643,zoom:3.653},
  flowers:{yaw:-.219,angle:.378,level:.882,x:-1.024,z:1.994,zoom:4.341},
  lotus:{yaw:-.298,angle:.374,level:.34,x:-2.47,z:4.106,zoom:4.622},
  shoal:{yaw:-.181,angle:.264,level:.454,x:-2.196,z:4.645,zoom:5.74},
  koi:{yaw:.123,angle:.686,level:.154,x:.026,z:6.837,zoom:4.61},
  frost:{yaw:.158,angle:.905,level:.218,x:.195,z:6.562,zoom:3.931},
  lake:{yaw:.086,angle:.461,level:.44,x:.029,z:5.276,zoom:2.741}
}

export class Director{
 constructor(lake,audio,reduced=false){
   this.lake=lake;this.audio=lake.audio=audio
   this.reduced=reduced
   this.t=0;this.id=0
   this.camera=frameFor(home,lake.ratio);this.weights=season(0)
   this.touring=false;this.paused=false
   this.focus='';this.trip=null;this.blend=null
   this.tell=()=>{};this.scheduled=null
   this.resetEffects()
   if(!reduced)this.play()
 }
 resetEffects(){
   this.spark=this.shake=this.step=this.touched=-1e4
   this.lamp=0;this.scheduled=null;this.shots=0
   this.lake.u.burst.value.w=-1e4
 }
 play(){
   this.t=0;this.paused=false;this.touring=true
   this.trip=null;this.blend=null
   this.focus='';this.id=0
   this.camera=viewAt(0,this.lake.ratio);this.weights=palette(0)
   this.lake.lastShadow=-100
   this.resetEffects()
   beginFilm(this.lake)
   this.audio.sync(0)
 }
 resize(){
   if(this.touring)this.camera=viewAt(this.t,this.lake.ratio)
   else if(this.focus==='home'||this.t===0)this.camera=frameFor(home,this.lake.ratio)
   else if(spots[this.focus]&&this.focus!=='boat')this.camera=frameFor(spots[this.focus],this.lake.ratio)
   this.trip=null
 }
 free(){
   if(this.touring){
     this.touring=false;this.id=dominant(this.weights)
     this.blend={time:this.t,source:this.weights.slice(),secs:1.29}
     this.lake.rings.forEach(r=>{if(r.z>this.t)r.z=-100})
     if(this.lake.u.burst.value.w>this.t)this.lake.u.burst.value.w=-100
     this.lake.actions.free()
   }
   this.paused=false
 }
 go(target,secs=1.626,tag=''){
   this.free()
   let from={...this.camera},to={...this.camera,...target}
   to.yaw=nearest(from.yaw,to.yaw)
   this.trip={from,to,start:this.t,duration:this.reduced?.14:secs}
   this.focus=tag
   this.scheduled=null
 }
 visit(key,secs){
    if(key==='home'){this.reset();return}
    let target=frameFor(spots[key],this.lake.ratio)
    if(key==='boat'){
      const p=this.lake.world.hull.position
      target.x=p.x;target.z=p.z
    }
    this.go(target,secs,key)
 }
 reset(){
   this.go(frameFor(home,this.lake.ratio),1.529,'home')
   this.lamp=0
 }
 change(id){
   const wasTour=this.touring
   this.free()
   this.scheduled=null
   this.id=(id+4)%4
   const cold=this.id===3||this.weights[3]>.152
   this.blend={source:this.weights.slice(),time:this.t,secs:this.reduced?.23:cold?4.57:2.324}
   const closeWater=['lake','lotus','shoal','koi','frost'].includes(this.focus)
   if(wasTour||this.focus==='orchard'||this.focus==='flowers'||(closeWater&&!cold))this.reset()
   if(this.id===3&&!this.reduced)this.tell('寒意渐起　点未冻的水面催生冰花',2250)
   this.audio.chord([261.625,293.665,220,195.998][this.id])
 }
 orbit(x,y){
   this.free();this.trip=null;this.focus='';this.scheduled=null
   this.camera.yaw+=x
   this.camera.angle=clamp(this.camera.angle+y,.136,1.342)
 }
 pan(dx,dy){
   this.free();this.trip=null;this.focus='';this.scheduled=null
   const c=this.camera,f=dy/Math.max(.32,sin(c.angle))
   c.x=clamp(c.x-dx*cos(c.yaw)-f*sin(c.yaw),-12,12)
   c.z=clamp(c.z+dx*sin(c.yaw)-f*cos(c.yaw),-9,10)
 }
 zoom(f,p=null){
   this.free()
   this.trip=null;this.focus='';this.scheduled=null
   let c=this.camera,old=c.zoom
   c.zoom=clamp(old*f,.714,7.88+4.564*smooth(1.07,.647,this.lake.ratio))
   if(p){
      const k=1-old/c.zoom
      c.x=clamp(c.x+(p.x-c.x)*k,-12,12)
      c.z=clamp(c.z+(p.z-c.z)*k,-9,10)
      c.level=clamp(c.level+(p.y-c.level)*k,.27,4.94)
   }
 }
 weather(){
   this.free()
   const game=this.lake.actions
   game.atmos=(game.atmos+1)%3
   // Weather is a direct user action. Set the target state immediately so a
   // rain toggle cannot leave only a few lake rings visible for several
   // frames while the atmospheric layer catches up.
   game.gust=game.atmos===1?1:0
   game.fair=game.atmos===2?1:0
   const sky=[['春日微风','盛夏流萤','秋日清风','冬雪轻落'][this.id],['春雨绵绵','盛夏骤雨','秋雨潇潇','大雪纷飞'][this.id],'云开天晴'][game.atmos]
   this.audio.chime([493.88,329.63,659.255][game.atmos],.047)
   this.tell(sky)
 }
 snowman(p){
   this.free()
   const world=this.lake.world
   if(!world.iceAt(p.x,p.z)){this.tell('这里还未结冰');return}
   const a=world.spawn('man',p.clone().setY(.518),V(),.324)
   a.body.angularVelocity.setZero()
   a.body.quaternion.setFromEuler(0,this.camera.yaw,0)
   this.lake.puff(V(p.x,.281,p.z),this.t)
   this.audio.chord(261.626)
   this.tell('雪人堆好了　试试用雪球撞它')
   return a
 }
 night(){
   this.free()
   let a=this.lake.actions
   a.night=!a.night
   this.audio.chord(a.night?164.81:246.94)
   this.tell(a.night?'暮色起，沿岸灯笼次第亮起':'天光渐明')
 }
 toss(point,scale=1,dir,skip=false){
   this.free()
   this.audio.swish?.(scale)
   return this.lake.world.throwAt(point,this.lake.u.eye.value,scale,dir,skip)
 }
 glide(){
   if(this.id===3){
     this.visit('lake',1.12)
     const tryBuild=()=>{
       if(this.id!==3)return
       if(!this.lake.world.iceAt(.243,5.669)){this.scheduled={at:this.t+.08,run:tryBuild};return}
       this.snowman(V(.243,0,5.669))
     }
     this.scheduled={at:this.t+.89,run:tryBuild}
     return
   }
   this.visit('lake',1.09)
   this.scheduled={at:this.t+1.05,run:()=>{
      if(this.lake.world.iceAt(-2.18,5.756)){this.tell('等冰化开再打水漂');return}
      this.toss(V(-2.18,0,5.756),1,V(1,0,-.076),true)
      this.tell('长按水面，拖远一点再松手，也能打水漂')
   }}
 }
 feed(p){
   const lake=this.lake
   lake.ring(p.x,p.z,this.t,1.03)
   lake.ring(p.x,p.z,this.t+.227,.483)
   lake.feed(p.x,p.z,this.t)
   this.audio.water()
 }
 watchFish(){
   this.visit('koi',1.273)
   this.scheduled={at:this.t+.94,run:()=>{
      const p=V(.03,0,6.773)
      if(this.lake.world.iceAt(p.x,p.z))return
      this.feed(p);this.tell('点水撒食　轻触锦鲤看它摆尾潜水')
   }}
 }
 callCrane(single=null){
   this.free()
   if(this.id===3||this.lake.world.frost.winter>.126){this.tell('待春回，白鹤再临浅滩');return}
   const mode=this.lake.callBirds(this.t,single)
   if(mode==='come'){
     if(!single||this.focus!=='shoal')this.visit('shoal',1.962)
     this.tell('白鹤将落在浅滩　轻点可惊飞')
   }else this.tell('白鹤展翅　按 C 可再唤回来')
   this.audio.chord(392)
 }
 light(point){
    this.free()
    if(this.lake.world.iceAt(point.x,point.z)){this.toss(point);return}
    this.lake.actions.lantern(point)
    this.lake.ring(point.x,point.z,this.t,.694)
    this.audio.chime(587.33,.062,0,2.43)
 }
 seasonal(){
   const lake=this.lake,game=lake.actions,t=this.t
   this.free()
   const key=['lake','flowers','orchard','lake'][this.id]
   let close=this.focus===key&&!this.trip
   if(!close)this.visit(key,1.458)
   const stamp=this.id,delay=close?0:this.reduced?.159:1.184
   const act=()=>{
     if(stamp!==this.id)return
     if(this.weights[stamp]<.69||stamp===3&&this.weights[3]<.805||stamp!==3&&lake.world.cold){
       this.scheduled={at:this.t+.054,run:act};return
     }
     if(stamp===0){
       const k=this.shots++
       this.light(V(-1.43+2.91*((k*3)%7)/6,0,5.416+.52*sin(k*4.71)))
       this.tell('按住河灯可拖动，轻甩松手让它漂远')
     }else if(stamp===1){
       this.gather(V(-1.318,.762,2.071))
       this.tell('蜂蝶会分头访花　点一只让它飞起')
     }else if(stamp===2){
       this.harvest()
     }else{
       let k=this.shots++
       this.toss(V(-1.633+1.039*(k%4),0,5.83+.483*sin(k*2.563)),.937,V(k%2?-.42:.87,0,-.26))
       this.tell('点冰面投雪球，拖住雪球可以再抛')
     }
   }
   if(delay)this.scheduled={at:t+delay,run:act}
   else act()
 }
 gather(point){
   this.lake.gather(point,this.t)
   this.lake.flowersFX.brush(point,this.t)
   this.audio.chime(783.99,.077)
   this.audio.chime(987.77,.052,.146)
 }
 harvest(point){
   const a=this.lake.actions
   const n=a.shake(this.t,point)
   this.shake=this.t
   this.audio.chime(293.66,.07,0,.832)
   this.tell(n?'摇落 '+n+' 枚柿子　可拖起再抛':'枝头新柿正在长大')
 }
 tap(kind,point,object){
   this.free()
   this.scheduled=null
   let lake=this.lake,t=this.t,u=lake.u,game=lake.actions,world=lake.world
   this.touched=t
   u.touch.value.set(point.x,point.y,point.z,1)
   const ice=world.cold
   if(object?.userData.moving){
     const a=object.userData.moving
     if(a.type==='man'){
       a.body.quaternion.setFromEuler(0,this.camera.yaw,0)
       a.body.position.y=.49;a.body.angularVelocity.set(0,3.11,0)
       a.body.velocity.set(0,1.234,0);a.body.wakeUp();this.audio.chime(392)
     }else if(a.type==='light'){
       a.body.velocity.set(-sin(this.camera.yaw)*1.148,.532,-cos(this.camera.yaw)*1.148)
       a.body.wakeUp();this.audio.water()
     }else{
       a.body.velocity.set(cos(this.camera.yaw)*1.694,2.8,-sin(this.camera.yaw)*1.694)
       a.body.wakeUp();this.audio.thud(a.type,1.466)
     }
     a.born=t;a.cast=null
   }else if(kind==='丹柿'){
     if(game.drop(object?.userData.fruit,t)){
       this.audio.chime(493.883,.051,0,.846)
       this.tell('摘下一枚柿子　按住可以拾起')
     }
   }else if(kind==='冰'||kind==='水'||kind==='锦鲤'){
     if(kind==='冰'||world.iceAt(point.x,point.z))return this.toss(point)
     if(this.id===3&&u.winter.value<.91){
        world.frost.seed(point.x,point.z,t)
        this.audio.ice(2.2);lake.ring(point.x,point.z,t,.35)
        return
     }
     if(kind==='锦鲤'){
        lake.startleFish(point.x,point.z,t,.936,object?.userData.swimmer)
        lake.ring(point.x,point.z,t,.904)
        game.fx.burst(t,point,'nibble',1.56)
        this.audio.water();return
     }
     if(game.night&&kind==='水'){this.light(point);return}
     this.feed(point)
   }else if(['水车','竹引泉'].includes(kind)){
     const close=this.focus==='mill'
     this.visit('mill')
     if(ice){this.tell('溪流已冻，春天再来推水车');return}
     if(close||kind==='竹引泉')world.flow=!world.flow
     else world.mill.angularVelocity.z+=.574
     this.tell(world.flow?'竹泉已开　再点水车可关水':'竹泉已关　水车正缓缓停转')
     if(world.flow)this.audio.water()
     else this.audio.chime(246.94)
   }else if(['月洞门','月扉','花墙','汀石'].includes(kind)){
     game.gateOpen=!game.gateOpen
     this.visit('gate')
     this.tell(game.gateOpen?'月洞初开　再点花墙合门':'月洞门已合')
     if(!ice)lake.ring(3.247,-4.183,t,.686)
     this.audio.chord(game.gateOpen?329.628:246.94)
   }else if(['栖霞塔','飞檐','山钟','钟屿'].includes(kind)){
     world.ringBell()
     if(this.focus==='tower'||kind==='山钟')this.visit('bell')
     else if(this.focus!=='bell')this.visit('tower')
     this.tell('栖霞塔　再点塔身可近观铜钟')
   }else if(['桥栏','拾月桥'].includes(kind)){
     if(this.focus==='bridge')this.visit('tower')
     else this.visit('bridge')
     if(!ice){
       lake.feed(-7.326,1.873,t)
       lake.ring(-6.916,.339,t,1.167)
     }else this.toss(V(-6.848,0,1.57))
     this.audio.chime(349.229,.068)
   }else if(['临水茶舍','黛瓦','槅扇','茶席'].includes(kind)){
     if(kind==='茶席'){
        game.open=true
        this.visit('tea');this.audio.water();this.tell('茶烟袅袅')
     }else{
       game.doorSwitch()
       this.visit(game.open?'hall':'home')
       this.tell(game.open?'临水茶舍　点茶壶近看茶席':'茶舍已掩扉')
       this.audio.chord(game.open?220:164.81)
     }
   }else if(['茶灯','渡灯','塔灯','月灯'].includes(kind)){
     this.night()
   }else if(['乌篷船','船桨','九曲栈'].includes(kind)){
     this.visit('boat')
     if(ice){
       this.tell('湖面封冻，待春水消融再行船')
       this.audio.ice(2);game.hit(world.hull.position.x-.769,world.hull.position.z+.524,.592)
     }else{
       const row=world.toggleBoat()
       this.tell(row?'开船了　再点乌篷船可以停下':'已停桨　点船继续')
       this.audio.water()
     }
   }else if(kind==='听雨亭'||kind==='石径'){
     if(this.focus==='kiosk'){this.reset();this.audio.chime(293.665);return}
     this.visit('kiosk',2.042);this.lamp=1
     this.audio.chord(195.998)
     if(kind==='石径')this.step=t
     lake.puff(V(.235,2.22,-1.13),t,2)
   }else if(kind==='虬枝'||kind==='松冠'||kind==='松枝'){
     this.shake=t
     this.change(this.id+1)
     lake.puff(point,t)
   }else if(kind==='睡莲'||kind==='浮萍'){
     if(world.iceAt(point.x,point.z)){this.toss(point);return}
     const f=lake.blooms.reduce((a,b)=>a.p.distanceToSquared(point)<b.p.distanceToSquared(point)?a:b)
     if(kind==='浮萍'&&f.p.distanceTo(point)>.82){
       lake.feed(point.x,point.z,t)
       lake.ring(point.x,point.z,t,1)
       lake.puff(point,t,1)
       this.audio.water()
     }else{
       const open=lake.flowersFX.bloom(f,t)
       if(open&&this.id===1)lake.gather(f.p,t)
       this.audio.chime(open?659.255:587.33,.064)
       this.audio.chime(open?987.77:440,.041,.302)
       if(open)this.audio.chime(1318.51,.031,.81)
     }
   }else if(kind==='丹顶鹤'){
     if(ice||this.id===3){this.tell('冬日鹤已南飞');return}
     this.callCrane(object?.userData.crane)
   }else if(kind==='玲珑石'||kind==='层岩'||kind==='溪石'){
     this.spark=t
     u.accent.value.copy(point)
     this.audio.chime(kind==='玲珑石'?146.83:196,.146,0,3.252)
     lake.puff(point,t,ice?0:2)
     if(ice)this.toss(point)
     else if(kind==='玲珑石')this.callCrane()
     else if(point.y<.654)lake.ring(point.x,point.z,t,1.257)
   }else if(this.id===2&&point.x>2.91&&point.x<5.85&&['山木','疏林','柿枝'].includes(kind)){
     this.harvest(point)
   }else if(['蜻蜓','蝶','蜂'].includes(kind)){
     lake.scatter(point,t,.51,object?.userData.insect)
     if(kind==='蜻蜓'){
       lake.ring(point.x,point.z,t,.58)
       game.fx.burst(t,point.clone().setY(.012),'nibble',.72)
     }
     this.audio.chime(kind==='蝶'?880:659,.043,0,.473)
   }else if(['花径','夏花'].includes(kind)){
     this.gather(point)
   }else if(kind==='春花'){
     lake.puff(point,t);this.shake=t
     this.audio.chime(739.99,.054)
   }else if(!ice&&['芳草','薜荔','石隙'].includes(kind)){
     lake.flowersFX.brush(point,t,false)
     lake.scatter(point,t,1.17)
     this.audio.chime(587.33,.037)
   }else if(this.id===1){
     const nearby=lake.scatter(point,t,1.84)
     if(!nearby)this.gather(point)
     else {this.audio.chime(739.99,.055);lake.puff(point,t,1)}
   }else{
     this.audio.chime(329.63+.25*point.x,.072)
     this.audio.chime(493.88,.05,.117)
     lake.puff(point,t,kind==='花径'||ice?0:1)
     this.shake=t
     if(ice)this.toss(point)
   }
 }
 update(delta){
   if(this.paused)return
   this.t+=delta
   const t=this.t,lake=this.lake,u=lake.u
   if(this.touring){
     this.camera=viewAt(t,lake.ratio);this.weights=palette(t)
     this.id=dominant(this.weights)
     filmEffects(lake,t)
     if(t>=duration){this.free();this.go(frameFor(home,lake.ratio),1.632,'home')}
   }else{
     if(this.trip){
       const {start,duration,from,to}=this.trip
       let progress=clamp((t-start)/duration)
       if(this.focus==='boat'){
         to.x=lake.world.hull.position.x;to.z=lake.world.hull.position.z
       }
       this.camera=interpolate(from,to,smooth(0,1,progress))
       if(progress>=1)this.trip=null
     }else if(this.focus==='boat'){
        let p=lake.world.hull.position,f=1-Math.exp(-delta*6.)
        this.camera.x=lerp(this.camera.x,p.x,f)
        this.camera.z=lerp(this.camera.z,p.z,f)
     }
     if(this.blend){
       const {time,source,secs}=this.blend
       let f=smooth(time,time+secs,t)
       this.weights=source.map((v,i)=>lerp(v,this.id===i?1:0,f))
       if(t>=time+secs)this.blend=null
     }
     if(this.scheduled&&t>=this.scheduled.at){
        let run=this.scheduled.run
        this.scheduled=null
        run()
     }
     u.shake.value=1.36*smooth(0,.135,t-this.shake)*smooth(2.4,.1,t-this.shake)
     u.jewel.value=.676*smooth(1.77,.0,t-this.spark)
     u.lantern.value+=(this.lamp-u.lantern.value)*(1-Math.exp(-delta*2.82))
     u.touch.value.w=smooth(1.287,.06,t-this.touched)
     if(t-this.step<2.84){
       let f=1-smooth(0,2.03,t-this.step)
       u.accent.value.set(1.012+1.198*sin(1.237*f),1.95-1.435*f,-.415+.471*f+1.974*(1-cos(f*1.237)))
       u.jewel.value=smooth(2.84,1.953,t-this.step)*1.059
     }
   }
 }
}
