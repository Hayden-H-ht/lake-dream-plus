import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
export async function bundle(entry='src/app.js',minify=true){
 const data=await build({entryPoints:[entry],format:'iife',platform:'browser',target:'es2020',bundle:true,minify,write:false,loader:{'.glsl':'text'},legalComments:'none'})
 return data.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
}
export async function compile(){
 const [code,tpl,license,cannon]=await Promise.all([bundle(),readFile('template.html','utf8'),readFile('node_modules/three/LICENSE','utf8'),readFile('CANNON-LICENSE.txt','utf8')])
 const html=tpl.replace('<!--SCRIPT-->',()=>'<script>/*\n'+license+'\n*/\n'+cannon+'\n'+code+'</script>')
 await writeFile('index.html',html)
 console.log('index.html',Buffer.byteLength(html),'bytes')
 return html
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)) await compile()
