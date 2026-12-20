// Offline frame exporter. Chrome runs the same self-contained shader pipeline
// without a visible window. No automation driver, browser profile or CDP needed.
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {mkdir,mkdtemp,writeFile,appendFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {resolve,join} from 'node:path'
import {existsSync} from 'node:fs'
import {bundle} from './build.mjs'
const opt=Object.fromEntries(process.argv.slice(2).map(q=>q.split('=')))
const out=resolve(opt.dir||'render')
await mkdir(out,{recursive:true})
const streamPath=join(out,'lake.h264')
if(opt.avc)await writeFile(streamPath,'',{flag:'wx'})
const host='127.0.0.1', prefix='/'+randomBytes(16).toString('hex')+'/'
const js=await bundle('src/export.js',false)
const html='<!DOCTYPE html><meta charset="utf-8"><script>const settings='+JSON.stringify(opt)+';\n'+js+'</script>'
const exe=[opt.chrome,process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(q=>q&&existsSync(q))
if(!exe) throw Error('Specify chrome=/path/to/chrome')
let worker,timer,completed=false,started=Date.now()
const folder=await mkdtemp(join(tmpdir(),'lake-film-'))
const elapsed=()=>((Date.now()-started)*.001).toFixed(1)+'s'
function stop(code=0){
 if(completed)return
 completed=true
 clearTimeout(timer)
 server.close()
 server.closeAllConnections()
 if(worker && worker.exitCode===null)worker.kill()
 process.exitCode=code
}
function ping(){
 clearTimeout(timer);timer=setTimeout(()=>{console.error('No frame from renderer in 120s');stop(1)},120000)
}
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(!req.url.startsWith(prefix)){res.writeHead(404);res.end();return}
 const action=req.url.slice(prefix.length)
 if(req.method==='GET'&&!action){
    res.writeHead(200,{'Content-Type':'text/html; charset=UTF-8'});res.end(html);return
 }
 if(req.method!=='POST'||Number(req.headers['content-length'])>50000000){res.writeHead(400);res.end();return}
 ping()
 const parts=[];for await(const p of req)parts.push(p)
 const buffer=Buffer.concat(parts)
 try{
  if(action==='log')console.log(elapsed(),String(buffer))
  else if(action==='bitstream'&&opt.avc)await appendFile(streamPath,buffer)
  else if(action==='done'||action==='fail'){
    console.log(elapsed(),String(buffer));res.end('ack')
    stop(action==='done'?0:1);return
  }else if(/^(frame|custom)\d{1,7}\.(jpg|png)$/.test(action)||action==='track.wav'){
    await writeFile(join(out,action),buffer)
  }else {res.writeHead(400);res.end();return}
  res.end('ok')
 }catch(e){console.error(e);stop(1)}
})
server.listen(0,host,()=>{
 ping()
 const url='http://'+host+':'+server.address().port+prefix
 worker=spawn(exe,['--headless','--no-first-run','--no-default-browser-check','--user-data-dir='+folder,'--disable-background-timer-throttling','--enable-gpu','--enable-webgl','--window-size=1280,720',url],{windowsHide:true,stdio:['ignore','ignore','pipe']})
 worker.stderr.on('data',data=>{if(/GL_INVALID|shader error|WebGL context lost/i.test(String(data)))console.error(String(data).slice(0,900))})
 worker.once('exit',code=>{if(!completed){console.error('Renderer exited',code);stop(1)}})
 worker.once('error',err=>{console.error(err);stop(1)})
})
process.on('SIGINT',()=>stop(1))
