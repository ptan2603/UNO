import fs from 'node:fs'
import network from '../network.js'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8')
const html=read('../Sac-Den-1.0.3.html')
const {page,pageTag,assets}=network.pack(html.slice(0,html.indexOf('function connect(first)'))+read('transport.js')+html.slice(html.indexOf('function requestGame(')))
const script="const page="+JSON.stringify(page)+",assets="+JSON.stringify(assets)+",pageTag="+JSON.stringify(pageTag)+";\n"+read('../portal.js').split('if (typeof module')[0]+read('../guard.js').split('module.exports=')[0]+read('../engine.js').split('if(typeof module')[0]+read('../lobby-core.js').split('\n').slice(1,-2).join('\n')+'\n'+read('rooms.js')
fs.writeFileSync(process.argv[2]||'index.mjs',script)
