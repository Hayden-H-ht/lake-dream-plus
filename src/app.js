import {Lake} from './engine.js'
import {Director} from './director.js'
import {Soundscape} from './sound.js'
import {controls,$} from './controls.js'
import {clamp} from './math.js'
const canvas=$('#lake')
$('#again').onclick=()=>location.reload()
function failure(text,error) {
  document.body.classList.remove('ready')
  $('#splash').hidden=false
  $('#startText').textContent=text
  $('#again').hidden=false
  $('.ray').hidden=true
  console.error(error)
}
function start(){
  const mobile=matchMedia('(pointer:coarse)').matches
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  const audio=new Soundscape()
  const quality=mobile||navigator.hardwareConcurrency<6?0:1
  const lake=new Lake(canvas,quality)
  const director=new Director(lake,audio,reduced)
  const draw=()=>lake.paint(director.t,director.camera,director.weights)
  const ui=controls(lake,director,audio,draw)
  let resScale=1,maxPixels=quality===1?3700000:1680000
  let prev=0,total=0,count=0,lastTune=0,dirty=true,stopped=false,ready=false
  function resize(){
    const w=innerWidth,h=innerHeight
    if(!w||!h)return
    const density=Math.min(2,Math.max(1.17,devicePixelRatio),Math.sqrt(maxPixels/(w*h)))*resScale
    lake.size(Math.max(1,Math.round(w*density)),Math.max(1,Math.round(h*density)))
    dirty=true
  }
  function update(now){
    if(stopped)return
    if(!document.hidden){
      const dt=prev?Math.max(0,(now-prev)/1000):0
      prev=now
      if(!director.paused||dirty){
        director.update(Math.min(.18,dt))
        draw()
        ui.refresh()
        dirty=false
        if(!ready){
          ready=true
          document.body.classList.add('ready')
          ui.wake(5650)
          setTimeout(()=>$('#splash').hidden=true,1140)
          prev=0
        }
        if(!director.paused && dt>0&&dt<.5&&now-lastTune>2800){
          count++;total+=dt
          if(count>=48){
            const fps=count/total
            let scale=clamp(resScale*(fps<28?.799:fps>52?1.083:1),.59,1)
            if(Math.abs(scale-resScale)>.022){resScale=scale;resize()}
            count=0;total=0;lastTune=now
          }
        }
      }
    }else prev=0
    requestAnimationFrame(update)
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();stopped=true
    failure('图形上下文中断，重新载入可继续游览。','context lost')
  })
  canvas.addEventListener('webglcontextrestored',()=>{if(stopped)location.reload()})
  window.addEventListener('resize',()=>{resize();director.resize()})
  document.addEventListener('visibilitychange',()=>prev=0)
  resize();director.resize()
  update(performance.now())
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try{start()}catch(e){failure('需要支持 WebGL 2 的浏览器。请用新版 Chrome 或 Edge 打开并启用硬件加速。',e)}
}))
