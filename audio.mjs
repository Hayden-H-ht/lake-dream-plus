import {compose} from './src/sound.js'
import {duration} from './src/timeline.js'
import {writeFile} from 'node:fs/promises'
const rate=44100, channels=compose(rate,duration,true)
const n=channels[0].length
const file=Buffer.alloc(44+n*4)
file.write('RIFF',0)
file.writeUInt32LE(file.length-8,4)
file.write('WAVEfmt ',8)
file.writeUInt32LE(16,16)
file.writeUInt16LE(1,20)
file.writeUInt16LE(2,22)
file.writeUInt32LE(rate,24)
file.writeUInt32LE(rate*4,28)
file.writeUInt16LE(4,32)
file.writeUInt16LE(16,34)
file.write('data',36)
file.writeUInt32LE(n*4,40)
for(let i=0;i<n;i++)for(let j=0;j<2;j++){
 const fade=Math.min(1,i/(rate*.678),(n-i)/(rate*.91))
 file.writeInt16LE(Math.round(channels[j][i]*32760*fade),44+4*i+2*j)
}
await writeFile(process.argv[2]||'track.wav',file)
console.log(n,'samples',n/rate,'seconds')
