import {check,replay,totals} from './engine.js'
const enc=new TextEncoder()
async function derive(password,salt){
 check(password.length>=12,'Choose at least 12 characters')
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function archive(events,password){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const raw=enc.encode(JSON.stringify({format:'lakshmi-1',created:new Date().toISOString(),events}))
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(password,salt),raw)
 return new Blob([salt,iv,bytes],{type:'application/octet-stream'})
}
export async function recover(buffer,password){
 const b=new Uint8Array(buffer)
 let payload
 try{
  const key=await derive(password,b.slice(0,16))
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(16,28)},key,b.slice(28))
  payload=JSON.parse(new TextDecoder().decode(raw),(key,value)=>{
   check(!['__proto__','constructor','prototype'].includes(key))
   return value
  })
 }catch{throw Error('Check passphrase and backup file')}
 const {format,events}=payload
 check(format==='lakshmi-1'&&Array.isArray(events)&&events.length>0,'Unsupported backup')
 const ids=new Set()
 for(const [i,e] of events.entries()){
  check(e.seq===i+1&&typeof e.id==='string'&&/^[A-Za-z0-9_-]+$/.test(e.id)&&!(e.id in Object.prototype)&&!ids.has(e.id)&&Number.isFinite(e.at),'Invalid event history')
  ids.add(e.id)
 }
 const state=replay(events)
 check(state.name&&!state.audit.some(e=>e.invalid),'Backup contains invalid events')
 for(const j of state.entries)totals(state,j)
 return {...payload,state}
}
