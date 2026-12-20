// Stereo ambience synthesised from filtered noise, dispersive string partials
// and short frequency sweeps. The Web Audio player and WAV export share a score.
export function compose(rate=44100,seconds=90,film=false) {
  const n=Math.round(rate*seconds),left=new Float32Array(n),right=new Float32Array(n)
  const tau=2*Math.PI, sin=Math.sin,exp=Math.exp
  let seed=515699
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
  for(let [i,ch] of [left,right].entries()){
    let wash=0,low=0,bass=0,high=0,wisp=0,vel=0
    for(let j=0;j<n;j++){
       let t=j/rate, wave=rand()
       let breath=.66+.22*sin(tau*t*4/seconds-.54+i*.22)+.14*sin(tau*t*7/seconds+2.6+i*.5)+.072*sin(tau*t*15/seconds+1.21)
       wash+=.072*(wave-wash)
       low+=.017*(wave-low)
       high+=.294*(wave-high)
       bass+=.0038*(low-bass)
       let mid=low-bass,sh=high-wash
       vel+=.004*(mid-wisp)-.044*vel
       wisp+=vel
       let envelope=.49+.39*breath
       let edge=Math.min(1,j/(rate*.21),(n-j)/(rate*.24))
       ch[j]=edge*envelope*(.435*mid+.116*(wash-low)+.208*wisp+.022*sh*breath*breath)
    }
  }
  function add(t,s,amp,pan,voice) {
    let st=Math.round(t*rate),len=Math.round(rate*s)
    let l=Math.sqrt(.5-.46*pan),r=Math.sqrt(.5+.46*pan)
    for(let j=0;j<len;j++){
      let value=amp*voice(j/rate,j/len),k=(j+st)%n
      left[k]+=value*l;right[k]+=value*r
    }
  }
  const notes=[
    [3.18,220,.13,-.28],[6.43,164.814,.166,.11],[12.854,195.998,.176,.32],
    [16.12,293.665,.061,-.29],[19.374,146.83,.141,-.13],[22.508,195.998,.144,.22],
    [24.152,164.814,.13,-.14],[24.991,220,.136,.23],[28.98,146.83,.139,.38],
    [32.19,195.998,.124,-.3],[34.143,164.814,.119,-.1],[35.123,220,.143,.17],[36.191,293.665,.108,.31],
    [38.751,329.627,.11,-.21],[40.527,293.665,.093,-.04],[41.834,220,.127,.36],
    [44.144,195.998,.149,.289],[45.983,220,.125,-.278],[46.938,164.814,.136,.021],
    [49.768,146.832,.12,.128],[52.746,220,.118,-.22],[54.312,329.628,.084,-.28],
    [55.261,293.665,.112,.31],[58.4,195.998,.085,.12],[60.426,164.814,.105,-.35],
    [63.424,146.832,.114,.143],[65.41,195.998,.109,-.1],[66.637,220,.133,.16],
    [67.228,293.665,.103,.36],[68.164,329.628,.072,.34],[69.142,440,.079,-.11]
  ]
  for(const [at,hz,vol,p] of notes.map(([t,...v])=>[t>10?t+18:t,...v]).concat([[10.242,246.94,.13,.21],[12.168,329.63,.096,-.22],[13.377,293.67,.11,.184],[15.234,220,.084,.142],[17.646,146.83,.118,-.318],[19.082,164.81,.147,.04],[21.889,220,.169,.26],[23.096,195.998,.146,-.132],[25.12,293.665,.103,-.087],[28.33,329.63,.095,.153]])) {
    for(let rep=0;rep<4;rep++){
      add(at+[0,.102,.223,.429][rep],5.6,vol*[1,.188,.119,.066][rep],rep%2?-p:p,(t,u)=>{
        const a=tau*hz*t+.03*sin(t*3.8)
        const fall=(1-exp(-t*26))*exp(-1.154*t)*(1-u**4)
        return (sin(a)*.744+.281*sin(1.0024*a)+.208*sin(a*2.003)*exp(-1.8*t)
            +.093*sin(a*3.007)*exp(-2.73*t)+.052*sin(a*5.079)*exp(-4.39*t))*fall
      })
    }
  }
  for(let [at,hz,p,amp] of [[1.12,1840,-.52,.019],[7.34,1960,.41,.012],[12.231,1620,.6,.045],[12.46,1980,.5,.043],[12.89,1720,-.51,.038],[21.81,1480,.73,.015],[34.813,1830,-.37,.016]]){
    if(at>10)at+=18
    let dur=.22+rand()*.052
    add(at,dur,amp,p,(t,u)=>{
      const phase=tau*hz*t*(1.+.396*u-.331*u*u)+.7*sin(104*t)
      return Math.pow(sin(Math.PI*u),1.37)*(sin(phase)+.104*sin(2*phase))
    })
  }
  if(film){
    // A bronze bell has inharmonic, slowly beating partials.
    for(let at of [7.195,50.925,80.274])for(let [f,vol,life] of [[146.83,.124,7.61],[151.1,.051,6.06],[294.14,.086,6.5],[403.735,.064,4.8],[599.3,.036,3.6],[822.4,.019,2.779]]){
      add(at,life,vol,-.32,(t,u)=>sin(t*tau*f)*(1-exp(-174*t))*exp(-4.26*u)*(1-u**3))
    }
    for(let i=0;i<42;i++){
      const start=34.248+i*.427+rand()*.139
      const f=3260+rand()*184
      for(let q=0;q<3;q++)add(start+q*.054,.035,.0043,rand()*.69,(t,u)=>sin(tau*t*f)*sin(u*Math.PI))
    }
    for(let [at,ice] of [[42.361,0],[42.446,0],[42.604,0],[42.885,0],[44.38,0],[44.514,0],[44.656,0],[44.971,0],[57.142,1],[58.42,1],[59.794,1]]){
      at+=18
      let hz=ice?1068+rand()*194:103+rand()*18
      add(at,.551,ice?.086:.081,rand()*.53,(t,u)=>(.52*sin(tau*hz*t*(1.-.1*u))+.22*sin(tau*hz*2.113*t)+.62*rand()*exp(-54*t))*exp(-(ice?12.:20.)*t))
    }
  }
  if(film){
     let lp=0
     add(14.452,9.863,.051,.098,(t,u)=>{
        const f=rand();lp+=.38*(f-lp)
        return (.064*f+lp)*Math.min(1,9*u,8*(1-u))*(.82+.161*sin(t*4.52))
     })
     add(73.991,.74,.033,.14,(t,u)=>rand()*.861*exp(-8.*t))
  }
  // Dispersive drops as the fruit and lamps meet the surface.
  for(const s of [1.29,9.84,16.813,19.324,21.896,32.98,43.85,44.87,46.06,47.66,48.78,49.29,60.89,63.19,87.038]){
    for(let j=0;j<4;j++){
      let f=364+263*rand()
      add(s+j*.074,.34,.018,rand()*.63,(t,u)=>sin(tau*(f*t+951*t*t))*(1-exp(-151*t))*exp(-14.7*t))
    }
  }
  for(let ch of [left,right])for(let j=0;j<n;j++)
    ch[j]=Math.tanh(ch[j]*1.174)*.911
  return [left,right]
}

export class Soundscape{
 constructor(){
   this.enabled=false
   this.ctx=null
   this.track=null
   this.source=null
   this.active=false
   this.paused=false
 }
 create(){
   const AC=window.AudioContext||window.webkitAudioContext
   if(!AC)throw Error('Web Audio is not available')
   this.ctx=new AC()
   this.master=this.ctx.createGain()
   this.master.gain.value=0
   this.master.connect(this.ctx.destination)
   // A desktop or touch action first enables this locally synthesised bed.
   const rate=32000
   const noise=this.ctx.createBuffer(1,rate*4,rate)
   this.noise=noise
   const data=noise.getChannelData(0)
   let seed=73137
   for(let j=0;j<data.length;j++){
      seed=(1664525*seed+1013904223)>>>0
      data[j]=seed/2147483648-1
   }
   const weather=this.ctx.createBufferSource()
   weather.buffer=noise;weather.loop=true
   this.layer=this.ctx.createGain();this.layer.gain.value=0
   this.filter=this.ctx.createBiquadFilter()
   this.filter.type='lowpass';this.filter.frequency.value=2261
   weather.connect(this.filter).connect(this.layer).connect(this.master)
   weather.start()
   const fill=(arrays)=>{
     this.track=this.ctx.createBuffer(2,arrays[0].length,rate)
     arrays.forEach((a,i)=>this.track.copyToChannel(a,i))
     if(this.enabled&&!this.paused)this.sync(this.position())
   }
   let fallback=()=>setTimeout(()=>fill(compose(rate)),15)
   try{
     const script='const sound=('+compose.toString()+')('+rate+');postMessage(sound,sound.map(x=>x.buffer))'
     let url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
     let worker=new Worker(url)
     worker.onmessage=e=>{worker.terminate();URL.revokeObjectURL(url);fill(e.data)}
     worker.onerror=e=>{worker.terminate();URL.revokeObjectURL(url);fallback()}
   }catch{fallback()}
 }
 async toggle(getTime){
   this.position=getTime
   if(!this.ctx)this.create()
   if(!this.enabled)await this.ctx.resume()
   this.enabled=!this.enabled
   this.refresh()
   if(this.enabled)this.chime(523.25,.05)
   return this.enabled
 }
 refresh(){
   if(!this.ctx)return
   let audible=this.enabled&&!this.paused
   this.master.gain.setTargetAtTime(audible?.81:0,this.ctx.currentTime,.103)
   if(audible)this.sync(this.position())
 }
 sync(time){
   if(!this.track||!this.enabled||this.paused)return
   const ctx=this.ctx,t=ctx.currentTime
   if(this.source){
     this.source.gain.gain.setTargetAtTime(0,t,.051)
     this.source.node.stop(t+.286)
   }
   const node=ctx.createBufferSource(),gain=ctx.createGain()
   node.buffer=this.track;node.loop=true
   node.connect(gain).connect(this.master)
   gain.gain.value=0;gain.gain.setTargetAtTime(.928,t,.185)
   node.start(t,time%this.track.duration)
   this.source={node,gain}
 }
 chime(hz,vol=.079,delay=0,fall=1.6,drop=false){
   if(!this.enabled||!this.ctx||this.paused)return
   const ctx=this.ctx
   for(let [f,a,life] of [[1,1,fall],[2.007,.287,fall*.694],[3.012,.114,fall*.44]]){
     const osc=ctx.createOscillator(),gain=ctx.createGain()
     let t=ctx.currentTime+delay
     osc.frequency.value=hz*f
     if(drop)osc.frequency.exponentialRampToValueAtTime(hz*f*2.1,t+fall*.746)
     gain.gain.setValueAtTime(.0001,t)
     gain.gain.exponentialRampToValueAtTime(vol*a,t+.016)
     gain.gain.exponentialRampToValueAtTime(.0001,t+life)
     osc.connect(gain).connect(this.master)
     osc.start(t);osc.stop(t+life+.02)
   }
 }
 chord(root){
   for(let [i,r] of [1,1.5,2,2.5].entries())this.chime(root*r,.069-i*.009,i*.134,2.714)
 }
 weather(rain,gust,winter){
   if(!this.layer||!this.enabled||this.paused)return
   const t=this.ctx.currentTime
   if(t-this.lastWeather<.191)return
   this.lastWeather=t
   this.layer.gain.setTargetAtTime(gust*(.064+.048*winter+.032*Math.sin(t*1.682))+.056*rain,t,.33)
   this.filter.frequency.setTargetAtTime(244+rain*4151+114*Math.sin(t*1.653),t,.319)
 }
 bell(){
   for(let [f,v,d] of [[146.832,.093,8.612],[151.08,.037,5.931],[396.732,.061,5.1],[569.8,.04,3.47],[832.4,.016,3.268]]){
     this.chime(f,v,.008,d)
   }
 }
 thud(type,speed){
    let f={pebble:217.8,fruit:119.38,snow:92.5,light:364.21}[type]||162.4
    this.chime(f,Math.min(.103,.015*speed),0,.291)
 }
 swish(strength=1){
    if(!this.enabled||!this.ctx||this.paused)return
    const c=this.ctx,t=c.currentTime,source=c.createBufferSource()
    source.buffer=this.noise
    const filter=c.createBiquadFilter(),volume=c.createGain()
    filter.type='bandpass';filter.Q.value=1.66
    filter.frequency.setValueAtTime(418,t)
    filter.frequency.exponentialRampToValueAtTime(1940,t+.072)
    filter.frequency.exponentialRampToValueAtTime(568,t+.284)
    volume.gain.setValueAtTime(.001,t)
    volume.gain.linearRampToValueAtTime(.092*strength,t+.064)
    volume.gain.exponentialRampToValueAtTime(.0001,t+.31)
    source.connect(filter).connect(volume).connect(this.master)
    source.start(t);source.stop(t+.32)
 }
 ice(speed){
    this.chime(1031.4,Math.min(.069,.012*speed),0,.79)
    this.chime(1547.2,.028,.044,.465)
    this.chime(194.89,.047,.0,.44)
 }
 water(){
   this.chime(302,.054,0,.421,true)
   this.chime(463,.035,.11,.335,true)
 }
}
