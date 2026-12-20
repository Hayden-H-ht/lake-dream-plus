import {T,V,clamp} from './math.js'
import {names} from './timeline.js'
import {pickObject,mouseHint,pointerRay,dragObject,waterAt} from './picking.js'
export {pickObject}
export const $=q=>document.querySelector(q)
export function controls(lake,director,sound,draw) {
 const canvas=$('#lake'), body=document.body,dialog=$('#guide')
 const buttons=[...document.querySelectorAll('.seasons button')]
 const hint=$('#instruction'), play=$('#play'),say=$('#notice')
 const drag=new Map()
 const map=$('#atlas'),tool=$('#seasonAction'),night=$('#night'),tip=$('#tooltip')
 let hoverTimer,holdTimer,lastKind='',firstBall=null
 const touch=matchMedia('(pointer:coarse)').matches
 const quick=['放河灯','引蜂蝶','摇柿树','投雪球']
 const helpText=['点水喂鱼　长按瞄准　游园图可唤鹤','点花引蝶　轻点惊飞　游园图可打水漂','点柿子摘果　拖住松手抛出','双击堆雪人　游园图可画冰花']
 let drawing=false
 function ink(value){
   drawing=value
   $('#finish').hidden=!value
   canvas.classList.toggle('drawing',value)
   hint.classList.toggle('gone',value)
   if(value){
     director.visit('frost',1.161)
     message('点一下生雪晶　拖动画霜花',1720)
   }
 }
 director.tell=message
 const closeMap=()=>{map.hidden=true;$('#map').setAttribute('aria-expanded','false')}
 const toggleMap=()=>{
   if(!map.hidden){closeMap();return}
   map.hidden=false;$('#map').setAttribute('aria-expanded','true');wake()
 }
 const hideTip=()=>{clearTimeout(hoverTimer);tip.hidden=true;canvas.classList.remove('over')}
 const relative=e=>{
    const rect=canvas.getBoundingClientRect()
    return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height]
 }
 const hover=e=>{
    hideTip()
    if(e.pointerType!=='mouse'||forceHide||drag.size||dialog.open||!map.hidden||drawing)return
    const [x,y]=relative(e)
    hoverTimer=setTimeout(()=>{
       const hit=pickObject(lake,x,y)
       const hint=mouseHint(lake,hit)
       if(!hint)return
       tip.textContent=hint;tip.hidden=false
       tip.style.left=clamp(e.clientX+14,8,innerWidth-tip.offsetWidth-8)+'px'
       tip.style.top=clamp(e.clientY-36,8,innerHeight-68)+'px'
       canvas.classList.add('over')
    },222)
 }
 let fadeTimer,noticeTimer,lastTap=0,tapX=0,tapY=0,former='',forceHide=false,pausedBefore=false
 if(touch)hint.textContent='滑动环视　双指缩放　轻触景物互动'
 function message(msg,wait=1600){
   say.textContent=msg;say.classList.add('show')
   clearTimeout(noticeTimer)
   noticeTimer=setTimeout(()=>say.classList.remove('show'),wait)
 }
 function wake(ms=3410){
   clearTimeout(fadeTimer)
   body.classList.remove('still')
   fadeTimer=setTimeout(()=>{
      if(dialog.open||!map.hidden||drag.size||director.paused)return
      hideTip()
      if(document.activeElement?.matches('button')&&!document.activeElement.matches(':focus-visible'))document.activeElement.blur()
      body.classList.add('still')
      hint.classList.add('gone')
   },ms)
 }
 function refreshSound(){
    let paused=director.paused||document.hidden||dialog.open
    if(sound.paused!==paused){sound.paused=paused;sound.refresh()}
 }
 function refresh(){
   const state=director.touring+' '+director.paused+' '+director.id+' '+lake.actions.night+' '+lake.actions.atmos
   if(state===former)return
   if(drawing&&(director.id!==3||director.touring))ink(false)
   $('#warmPlay').hidden=director.id===3
   $('#coldPlay').hidden=director.id!==3
   $('#cast').textContent=director.id===3?'投雪球':'投卵石'
   night.setAttribute('aria-pressed',String(lake.actions.night))
   $('#weather').setAttribute('aria-pressed',String(lake.actions.atmos===1))
   $('#weather').title=['切换天气','转晴','恢复时令天气'][lake.actions.atmos]+' · T'
   $('#weather').dataset.mode=lake.actions.atmos
   former=state
   tip.hidden=true
   tool.querySelector('span').textContent=quick[director.id]
   tool.setAttribute('aria-label',quick[director.id])
   tool.title=quick[director.id]+' · E'
   tool.querySelector('use').setAttribute('href','#seasonIcon'+director.id)
   if(!director.touring&&!drawing){
      hint.classList.remove('gone')
      hint.textContent=helpText[director.id]
   }else if(!drawing)hint.textContent=touch?'滑动环视　双指缩放　轻触景物互动':'拖动环视　滚轮缩放　点击景物互动'
   body.classList.toggle('playing',director.touring&&!director.paused)
   const title=director.paused?'继续':director.touring?'暂停':'观四时'
   play.querySelector('span').textContent=title
   play.setAttribute('aria-label',title==='观四时'?'自动演示':title)
   play.title=title==='观四时'?'从头演示四时变化':title+' · 空格'
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===director.id)))
   refreshSound()
 }
 function call(fn){
   if(drawing)ink(false)
   forceHide=false;body.classList.remove('clean')
   closeMap();hideTip();fn();refresh();wake(4850)
 }
 const pause=()=>call(()=>{director.paused=!director.paused})
 function togglePlay(){
   if(director.touring||director.paused)pause()
   else call(()=>director.play())
 }
 async function toggleSound(){
   try{
     let enabled=await sound.toggle(()=>director.t)
     $('#audio').setAttribute('aria-pressed',String(enabled))
     $('#audio').setAttribute('aria-label',enabled?'关闭声音':'开启声音')
     message(enabled?'声音已开启':'声音已关闭',1120)
   }catch{message('浏览器暂时无法播放声音')}
 }
 function toggleGuide(){
   if(dialog.open){dialog.close();return}
   closeMap();hideTip();pausedBefore=director.paused
   dialog.showModal()
   director.paused=true;refresh();refreshSound()
 }
 dialog.addEventListener('close',()=>{
   director.paused=pausedBefore
   refreshSound();refresh();wake()
 })
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return
   let b=dialog.getBoundingClientRect()
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
 })
 async function fullscreen(){
   try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
    else {clean();message('已切换到纯画面，轻触可返回')}
   }catch{message('当前浏览器暂不支持全屏')}
 }
 document.addEventListener('fullscreenchange',()=>$('#wide').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏'))
 function clean(){
   closeMap();hideTip();forceHide=!forceHide
   if(forceHide)canvas.focus({preventScroll:true})
   body.classList.toggle('clean',forceHide);wake()
 }
 function capture(){
   try{
     const w=lake.width,h=lake.height,ratio=lake.ratio
     const target=Math.min(3840,Math.max(w,Math.min(2560,2440*ratio)))
     lake.size(target,Math.round(target/ratio))
     lake.paint(director.t,director.camera,director.weights,true)
     canvas.toBlob(blob=>{
       if(!blob){message('浏览器无法生成图片');return}
       const a=document.createElement('a')
       a.href=URL.createObjectURL(blob)
       a.download='云汀四时·'+names[director.id]+'-'+Date.now()+'.png'
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
       message('已生成无界面图片')
     },'image/png')
     lake.size(w,h);draw()
   }catch{message('暂时无法保存画面')}
 }
 const circlet='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#ffefd0" d="M23 3C11 3 3 13 3 24S13 45 23 44.5C37 44 45 34 44 22 43 9 34 3 23 3Z"/><path stroke="#fbe8c3" stroke-width=".8" d="M20 2C9 3 1 14 1 24M41 37Q35 46 23 46"/></svg>'
 buttons.forEach((b,i)=>{
    b.insertAdjacentHTML('beforeend',circlet)
    b.addEventListener('click',()=>call(()=>director.change(i)))
 })
 play.onclick=togglePlay
 tool.onclick=()=>call(()=>director.seasonal())
 $('#weather').onclick=()=>call(()=>director.weather())
 night.onclick=()=>call(()=>director.night())
 $('#map').onclick=toggleMap
 $('#closeMap').onclick=closeMap
 $('#feed').onclick=()=>call(()=>director.watchFish())
 $('#birds').onclick=()=>call(()=>director.callCrane())
 $('#skip').onclick=()=>call(()=>director.glide())
 $('#buildMan').onclick=()=>call(()=>director.glide())
 $('#etch').onclick=()=>call(()=>ink(true))
 $('#finish').onclick=()=>{ink(false);wake()}
 $('#erase').onclick=()=>call(()=>{lake.actions.traces.clear();message('霜痕已拂去')})
 map.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>call(()=>{
    const dest=b.dataset.view
    director.visit(dest)
    if(dest==='tower')lake.world.ringBell()
    if(dest==='gate'){lake.actions.gateOpen=true;sound.chime(246.94)}
    if(dest==='hall'){lake.actions.open=true;sound.chord(196)}
    if(dest==='kiosk')director.lamp=1
 }))
 $('#tidy').onclick=()=>call(()=>{
    director.free();lake.actions.clear();message('已收起散物')
 })
 $('#cast').onclick=()=>call(()=>{
    if(director.id===3){director.seasonal();return}
    const go=()=>director.toss(V(-.79,0,5.86),1,V(.964,0,-.157))
    director.visit('lake',1.18)
    director.scheduled={at:director.t+1.03,run:go}
 })
 document.addEventListener('pointerdown',e=>{
    if(!map.hidden&&!map.contains(e.target)&&!$('#map').contains(e.target))closeMap()
 })
 $('#reset').onclick=()=>call(()=>director.reset())
 $('#help').onclick=toggleGuide
 $('#close').onclick=()=>dialog.close()
 $('#audio').onclick=toggleSound
 $('#wide').onclick=fullscreen
 $('#photo').onclick=capture
 const length=()=>{let [a,b]=[...drag.values()];return Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))}
 const onInput=()=>{if(forceHide){forceHide=false;body.classList.remove('clean')}wake()}
 const cancelHand=()=>{
   clearTimeout(holdTimer)
   lake.world.release()
   lake.actions.setAim(null)
 }
 function aim(p,target){
    if(!target)return
    const start=p.launch
    const delta=target.clone().sub(start).setY(0)
    if(delta.length()<.25){
       const eye=lake.u.eye.value
       delta.set(-eye.x-.5*eye.z,0,-eye.z+.5*eye.x).normalize().multiplyScalar(2.31)
    }
    delta.clampLength(.275,6.841)
    const end=start.clone().add(delta).setY(0)
    const range=delta.length()
    const arc=lake.world.trajectory(end,lake.u.eye.value,clamp(.942+.035*range,.97,1.176),null,start,range>2.984)
    if(arc.skip&&!lake.actions.aim?.skip)message('贴水出手　松开打水漂',747)
    lake.actions.setAim(arc)
 }
 function stroke(p,x,y){
    const q=waterAt(lake,x,y)
    if(!q||!lake.world.iceAt(q.x,q.z)||lake.world.ground(q.x,q.z)>-.01){
       p.last=null;return
    }
    if(p.last&&q.distanceToSquared(p.last)<.0029)return
    if(!p.last||p.last.distanceToSquared(q)>4){
       p.last=q
       sound.chime(836+.124*q.x,.023,0,.761)
    }
    lake.actions.traces.draw(p.last,q,director.t)
    p.last=q
 }
 function pickup(p,item,sx,sy){
   if(!item)return
   director.free()
   director.trip=null;director.focus='';director.scheduled=null
   const pos=V().copy(item.body.position)
   const ray=pointerRay(lake,sx,sy)
   p.plane=new T.Plane().setFromNormalAndCoplanarPoint(lake.u.eye.value,pos)
   let q=ray.ray.intersectPlane(p.plane,V())
   p.offset=pos.clone().sub(q)
   p.target=pos
   p.speed=V();p.when=performance.now()
   p.hand=true;p.moved=true
   lake.world.grab(item,pos)
   canvas.classList.add('carrying')
 }
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('pointerleave',hideTip)
 canvas.addEventListener('pointerdown',e=>{
    if(![0,1,2].includes(e.button)||drag.size>=2)return
    onInput();hideTip();closeMap()
    canvas.setPointerCapture(e.pointerId)
    const [u,v]=relative(e)
    const p={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,u,v,moved:false,pan:e.button!==0||e.shiftKey}
    drag.set(e.pointerId,p)
    if(drag.size>1){
       for(let pp of drag.values()){pp.moved=true;pp.hand=false;pp.hit=null;pp.launch=null;pp.ink=false}
       cancelHand();canvas.classList.remove('carrying');return
    }
    if(p.pan)return
    if(drawing){
       p.ink=true;p.moved=true
       director.free();director.trip=null
       stroke(p,u,v)
       if(!p.last)message('请在已经结冰的湖面落笔')
       return
    }
    if(lake.world.items.length||director.id===2){
       let hit=pickObject(lake,u,v)
       if(hit?.object?.userData?.moving||hit?.kind==='丹柿')p.hit=hit
    }
    holdTimer=setTimeout(()=>{
       if(!drag.has(e.pointerId)||drag.size>1||p.moved||p.hit)return
       const h=pickObject(lake,p.u,p.v)
       if(!['水','冰','锦鲤'].includes(h?.kind))return
       if(Math.max(Math.abs(h.p.x),Math.abs(h.p.z))>24)return
       director.free()
       director.trip=null;director.focus='';director.scheduled=null
       p.launch=h.p.clone().setY(.513)
       p.moved=true
       canvas.classList.add('carrying')
       aim(p,h.p)
       message(h.kind==='冰'?'拖动瞄准，松手投雪球':'拖远些打水漂，松手抛出',1190)
    },422)
 })
 canvas.addEventListener('pointermove',e=>{
   const p=drag.get(e.pointerId)
   if(!p){hover(e);return}
   let dx=e.clientX-p.x,dy=e.clientY-p.y
   if(drag.size===2){
     let was=length()
     p.x=e.clientX;p.y=e.clientY
     let f=length()/was
     director.zoom(clamp(f,.8,1.25))
     const scale=lake.u.span.value/innerHeight
     director.pan(dx*scale*.5,dy*scale*.5)
   }else{
     if(!p.moved&&Math.hypot(p.sx-e.clientX,p.sy-e.clientY)<5)return
     clearTimeout(holdTimer)
     if(p.hit&&!p.moved){
       const data=p.hit.object.userData
       let a=data.moving
       if(data.fruit)a=lake.actions.drop(data.fruit,director.t,V())
       if(a&&lake.world.items.includes(a))pickup(p,a,p.u,p.v)
     }
     p.moved=true;p.x=e.clientX;p.y=e.clientY
     if(p.ink){
       stroke(p,...relative(e))
     }else if(p.launch){
       aim(p,waterAt(lake,...relative(e)))
     }else if(p.hand){
       const point=dragObject(lake,p,...relative(e))
       if(!point)return
       const now=performance.now()
       const period=Math.max(5,now-p.when)
       let velocity=point.clone().sub(p.target).multiplyScalar(1000/period).clampLength(0,8.19)
       p.speed.lerp(velocity,1-Math.exp(-period/31))
       p.when=now;p.target=point
       lake.world.moveHand(point)
     }else if(p.pan){
       let f=lake.u.span.value/innerHeight
       director.pan(dx*f,dy*f)
     }else director.orbit(-dx*4.17/Math.max(670,innerWidth),dy*1.71/Math.max(491,innerHeight))
   }
   refresh()
 })
 function release(e,doTap){
   const p=drag.get(e.pointerId)
   if(!p)return
   clearTimeout(holdTimer)
   drag.delete(e.pointerId)
   if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)
   let now=performance.now()
   if(p.launch){
      const arc=lake.actions.aim
      lake.actions.setAim(null)
      canvas.classList.remove('carrying')
      if(doTap&&arc){lake.world.cast(arc);sound.swish(1)}
   }else if(p.hand){
      const speed=p.speed.multiplyScalar(clamp((143-(now-p.when))/83))
      if(doTap&&speed.length()>.526){
         const forward=lake.u.eye.value.clone().setY(0).normalize()
         speed.addScaledVector(forward,-Math.max(0,speed.y)*.246)
         speed.y=Math.max(.82+.162*speed.length(),speed.y)
         sound.swish(clamp(speed.length()/4,.45,1.34))
      }
      lake.world.release(doTap?speed:V())
      canvas.classList.remove('carrying')
   }else if(doTap&&!p.moved&&!p.pan){
      const item=p.hit||pickObject(lake,...relative(e))
      if(item){
        const twice=item.kind===lastKind&&now-lastTap<366&&Math.hypot(e.clientX-tapX,e.clientY-tapY)<23
        const settledBall=firstBall&&lake.world.items.includes(firstBall)&&firstBall.body.velocity.length()<.35
        if(item.kind==='冰'&&twice&&settledBall){
           if(firstBall&&lake.world.items.includes(firstBall))lake.world.remove(firstBall)
           director.snowman(item.p)
           firstBall=null
        }else{
           const thrown=director.tap(item.kind,item.p,item.object)
           firstBall=item.kind==='冰'?thrown:null
        }
        lastKind=twice?'':item.kind
        lastTap=now;tapX=e.clientX;tapY=e.clientY
      }
   }
   refresh();wake()
 }
 canvas.addEventListener('pointerup',e=>release(e,true))
 canvas.addEventListener('pointercancel',e=>release(e,false))
 canvas.addEventListener('lostpointercapture',e=>release(e,false))
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();onInput();hideTip()
   if(lake.world.drag||lake.actions.aim)return
   const p=pointerRay(lake,...relative(e)).ray.intersectPlane(
      new T.Plane().setFromNormalAndCoplanarPoint(lake.u.eye.value,V(director.camera.x,director.camera.level,director.camera.z)),V())
   director.zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?500:1),-137,137)*.001689),p)
   refresh()
 },{passive:false})
 window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!forceHide)wake()})
 window.addEventListener('pointerdown',()=>wake())
 function cancelGesture(){
   if(!drag.size)return
   drag.clear();cancelHand();canvas.classList.remove('carrying')
 }
 window.addEventListener('blur',cancelGesture)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelGesture();refreshSound()})
 window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||dialog.open)return
    if(e.code==='Tab'){onInput();return}
    if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return
    const key=e.key.toLowerCase()
    if(drag.size){if(key==='escape')cancelGesture();return}
    if(e.repeat&&!['arrowleft','arrowright','arrowdown','arrowup','-','=','+'].includes(key))return
    const command={
      ' ':pause, 'm':toggleSound, 'p':capture, 'r':()=>director.reset(), 'f':fullscreen,'h':clean,'?':toggleGuide,
      't':()=>director.weather(),
      's':()=>{if(director.id===3)call(()=>director.glide());else message('冬日冰面上可以堆雪人')},
      'i':()=>{if(drawing)ink(false);else if(director.id===3)call(()=>ink(true));else message('入冬后可以在冰上画花')},
      'j':()=>{if(director.id===3)message('冰封时锦鲤潜入深水');else call(()=>director.watchFish())},
      'k':()=>{if(director.id===3)message('等冰化开再打水漂');else call(()=>director.glide())},
      'e':()=>call(()=>director.seasonal()),'n':()=>director.night(),'g':toggleMap,'b':()=>director.tap('山钟',lake.buildings.bell.position),
      'c':()=>call(()=>director.callCrane()),
      'escape':()=>{if(!map.hidden){closeMap();return}if(drawing)ink(false);else if(forceHide)clean();else director.reset()},
      'arrowup':()=>director.orbit(0,.043),'arrowdown':()=>director.orbit(0,-.043),
      'arrowleft':()=>director.orbit(-.093,0),'arrowright':()=>director.orbit(.093,0),
      '=':()=>director.zoom(1.115),'+':()=>director.zoom(1.115),'-':()=>director.zoom(.893)
    }[key]
    if('1234'.includes(key)&&key.length===1){e.preventDefault();call(()=>director.change(+key-1));return}
    if(command){e.preventDefault();command();refresh();wake()}
 })
 refresh();wake(5880)
 return {refresh,wake,message}
}
