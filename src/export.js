import {frameFor,viewAt,palette,beginFilm,filmEffects} from './timeline.js'
import {Lake,home} from './engine.js'
import {spots} from './director.js'
async function send(key,body) {
 const response=await fetch(key,{method:'POST',body})
 if(!response.ok)throw Error(response.status+' '+key)
}
async function frames() {
 let o=settings
 const w=+(o.w||1920),h=+(o.h||1080),q=+(o.q||2),ss=+(o.ss||1),fps=+(o.fps||30)
 const canvas=document.createElement('canvas'), errors=[]
 const old=console.error
 console.error=(...args)=>{errors.push(args.join(' '));old(...args)}
 const lake=new Lake(canvas,q)
 lake.size(Math.round(w*ss),Math.round(h*ss))
 lake.renderer.debug.onShaderError=(gl,prg,v,f)=>{
   for(let stage of [v,f]){
    let log=gl.getShaderInfoLog(stage)
    if(log)errors.push(log+'\n'+gl.getShaderSource(stage).split('\n').map((s,i)=>(i+1)+' '+s).filter(s=>s.length&&log.includes(':'+s.split(' ')[0]+':')).join('\n'))
   }
 }
 let count=Number(o.count||1),start=Number(o.start||0)
 let times=o.times?o.times.split(',').map(Number):Array.from({length:count},(_,i)=>(start+i)/fps)
 const out=document.createElement('canvas')
 out.width=w;out.height=h
 const ctx=out.getContext('2d',{alpha:false})
 const format=o.png?'png':'jpg'
 const gl=lake.renderer.getContext()
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 await send('log','WebGL '+(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'')+' | '+lake.main.children.length+' meshes at '+canvas.width+'×'+canvas.height)
 if(o.auto)beginFilm(lake)
 if(o.bench){
   lake.paint(0,home,[1,0,0,0],true)
   const pixel=new Uint8Array(4)
   gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   const t0=performance.now(),n=Number(o.bench)
   for(let j=0;j<n;j++){
     lake.paint((j+1)/45,home,[1,0,0,0])
     if(j%4===3)gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   }
   gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   await send('log','Offline renderer throughput '+(n*1000/(performance.now()-t0)).toFixed(1)+' fps')
 }
 let encoder,chunkCount=0,chain=Promise.resolve(),parts=[]
 const drain=()=>{
   if(!parts.length)return
   const data=new Blob(parts)
   parts=[]
   chain=chain.then(()=>send('bitstream',data))
 }
 if(o.avc){
   const config={codec:'avc1.64002a',width:w,height:h,bitrate:+o.avc*1e6,framerate:fps,
      latencyMode:'realtime',avc:{format:'annexb'}}
   if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('WebCodecs AVC unavailable')
   encoder=new VideoEncoder({error:e=>errors.push(e.message),output:chunk=>{
     const bytes=new Uint8Array(chunk.byteLength)
     chunk.copyTo(bytes)
     parts.push(bytes);chunkCount++
     if(parts.length>=18)drain()
   }})
   encoder.configure(config)
 }
 for(let i=0;i<times.length;i++){
   let time=times[i]
   let cam={...home,zoom:+(o.zoom||1),angle:+(o.angle||home.angle),yaw:+(o.yaw||0),level:+(o.level||home.level),x:+(o.x||0),z:+(o.z||0)}
   if(o.dusk){lake.actions.dusk=1;lake.actions.night=true}
   if(o.open){lake.actions.open=true}
   if(o.gate)lake.actions.gateOpen=true
   if(o.weather){
     lake.actions.atmos=+o.weather
     lake.actions.gust=+(o.weather==='1')
     lake.actions.fair=+(o.weather==='2')
   }
   if(o.snowman&&i===1){
     let a=lake.world.spawn('man',lake.u.eye.value.clone().set(.243,.516,5.669),undefined,.324)
     a.body.angularVelocity.setZero()
   }
   if(o.salvo&&i===1)lake.actions.shake(lake.world.time)
   if(o.toss&&i===1)lake.world.throwAt(lake.u.eye.value.clone().set(0,0,5.8),lake.u.eye.value)
   let colors=[1,0,0,0]
   if(o.season){colors.fill(0);colors[+o.season]=1}
   if(o.cases){
     const [season,yaw,zoom,x,level,z,angle,dusk,open]=o.cases.split(':')[i].split(',').map(Number)
     colors.fill(0);colors[season]=1
     cam={...home,yaw:yaw||0,zoom:zoom||1,x:x||0,level:level??home.level,z:z||0,angle:angle||home.angle}
     lake.actions.dusk=dusk||0;lake.actions.night=!!dusk
     lake.actions.door=open||0;lake.actions.open=!!open
   }
   if(o.view&&spots[o.view])cam={...spots[o.view]}
   if(o.fit)cam=frameFor(cam,w/h)
   if(i===1&&o.bloom)lake.flowersFX.bloom(lake.blooms[+o.bloom],lake.world.time)
   if(i===1&&o.brush)lake.flowersFX.brush(lake.u.eye.value.clone().set(...o.brush.split(',').map(Number)),lake.world.time)
   if(o.auto){cam=viewAt(time,w/h);colors=palette(time);filmEffects(lake,time)}
   lake.paint(time,cam,colors,true)
   if(errors.length)throw Error(errors.join('\n'))
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL frame failed')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(canvas,0,0,w,h)
   let idx=String(i+start).padStart(5,'0')
   if(encoder){
      const videoFrame=new VideoFrame(out,{timestamp:Math.round(i*1000000/fps),duration:Math.round(1000000/fps)})
      encoder.encode(videoFrame,{keyFrame:i%(fps*2)===0})
      videoFrame.close()
      if(encoder.encodeQueueSize>8)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
      if(i%120===119)await chain
   }else{
      const data=await new Promise(resolve=>out.toBlob(resolve,o.png?'image/png':'image/jpeg',Number(o.jpeg||.975)))
      await send('frame'+idx+'.'+format,data)
   }
   if(i%60===0)await send('log',idx+' / '+times.length+' | '+lake.renderer.info.render.triangles+' triangles, '+lake.renderer.info.render.calls+' calls')
 }
 if(encoder){
    await encoder.flush()
    drain();await chain
    encoder.close()
    if(chunkCount!==times.length)throw Error('Encoder returned '+chunkCount+' chunks')
 }
 await send('done','Rendered '+times.length+' frames')
}
frames().catch(e=>send('fail',e.stack||e.message||String(e)))
