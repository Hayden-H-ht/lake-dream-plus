import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const server=createServer(async(req,res)=>{
 if (['/','/index.html'].includes(req.url.split('?')[0])) {
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  res.end(await readFile(new URL('./index.html',import.meta.url)))
 } else {res.writeHead(404);res.end()}
})
const port=Number(process.argv[2]||4173)
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
