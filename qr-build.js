const fs=require('node:fs')
const modules=fs.readdirSync('qr').filter(f=>f.endsWith('.js')).sort().map(f=>{
 const source=fs.readFileSync('qr/'+f,'utf8')
 return JSON.stringify('./'+f.slice(0,-3))+':function(module,require){\n'+source+'\n}'
})
module.exports='const InviteQR=(()=>{const mods={'+modules.join(',\n')+'},cache={};function use(id){if(!cache[id]){const m=cache[id]={exports:{}};mods[id](m,use)}return cache[id].exports}return use("./index")})()'
