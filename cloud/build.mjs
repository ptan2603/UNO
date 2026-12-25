import fs from 'node:fs'
import network from '../network.js'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8')
const html=read('../Sac-Den-1.6.0.html')
// GTK shares an origin with the portal. Keep every request under the game mount.
const gtk=process.argv[2]==='--gtk'
const mount=gtk?'/sac-den':''
const transport=read('transport.js').replace("fetch('/game'", "fetch('"+mount+"/game'")
const client=html.slice(0,html.indexOf('function connect(first)'))+transport+html.slice(html.indexOf('function requestGame('))
const {page,pageTag,assets}=network.pack(gtk?client.replace("/*GTK_MOUNT*/''",JSON.stringify(mount)):client,mount)
if(gtk){
 const out=process.argv[3]
 if(!out||!path.isAbsolute(out))throw Error('Provide an absolute GTK checkout path')
 const art=path.join(out,'public/sac-den/art')
 fs.mkdirSync(art,{recursive:true})
 for(const [url,file] of Object.entries(assets)){
  fs.writeFileSync(path.join(art,path.basename(url)),Buffer.from(file.base64,'base64'))
  delete assets[url]
 }
 fs.mkdirSync(path.join(out,'services/sac-den'),{recursive:true})
}
const script="const page="+JSON.stringify(page)+",assets="+JSON.stringify(assets)+",pageTag="+JSON.stringify(pageTag)+";\n"+read('../portal.js').split('if (typeof module')[0]+read('../guard.js').split('module.exports=')[0]+read('../engine.js').split('if(typeof module')[0]+read('../lobby-core.js').split('\n').slice(1,-2).join('\n')+'\n'+read('duel.js')+'\n'+read('rooms.js')
if(gtk){
 const banner='// Generated from ptan2603/UNO by cloud/build.mjs --gtk. Do not edit.\n'
 fs.writeFileSync(path.join(process.argv[3],'services/sac-den/worker.mjs'),banner+'export const schema='+JSON.stringify(read('schema.sql'))+';\n'+script)
}else fs.writeFileSync(process.argv[2]||'index.mjs',script)
