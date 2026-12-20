// Trusted posting service. Run outside the public static site, behind HTTPS.
import {createServer} from 'node:http'
import {initializeApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {getFirestore,Timestamp} from 'firebase-admin/firestore'
import {validateAppend} from '../validation.js'

const origin=process.env.BOOKS_ORIGIN
if(!origin||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('Set BOOKS_ORIGIN to the exact HTTPS origin')
initializeApp()
const db=getFirestore(),auth=getAuth()
const roster=db.doc('access/team'),head=db.doc('books/main'),stream=db.collection('events')
createServer(async(req,res)=>{
 const finish=(code,message='')=>{res.writeHead(code);res.end(message)}
 if(req.url!=='/post'||req.headers.origin!==origin)return finish(403)
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Access-Control-Allow-Headers','authorization,content-type')
 res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
 if(req.method==='OPTIONS')return finish(204)
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')return finish(400)
 try{
  const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
  if(!token)return finish(401)
  const {uid}=await auth.verifyIdToken(token,true)
  const parts=[];let size=0
  for await(const part of req){
   size+=part.length
   if(size>850000)return finish(413)
   parts.push(part)
  }
  const {kind,data,expected}=JSON.parse(Buffer.concat(parts).toString('utf8'))
  const doc=stream.doc()
  await db.runTransaction(async tx=>{
   const team=(await tx.get(roster)).data()
   if(!team||team.pilotWrites===true||!team.uids.includes(uid))throw Error('Access')
   const last=(await tx.get(head)).data()
   if((last?.seq??0)!==expected)throw Error('Conflict')
   const rows=await tx.get(stream.orderBy('seq'))
   const history=rows.docs.map(x=>({...x.data(),id:x.id,at:x.data().at.toMillis()}))
   const at=Timestamp.now(),seq=expected+1
   const entry={kind,data,actor:uid,seq,at}
   const next=validateAppend(history,{...entry,id:doc.id,at:at.toMillis()})
   const remaining=team.uids.filter(id=>Object.hasOwn(next.admins,id))
   if(!remaining.length)throw Error('No remaining access')
   if(remaining.length!==team.uids.length)tx.update(roster,{uids:remaining})
   tx.create(doc,entry)
   tx.set(head,{last:doc.id,seq})
  })
  finish(204)
 }catch{finish(409,'Posting refused. Check access, refresh the books and review the entry.')}
}).listen(Number(process.env.PORT||8080),'127.0.0.1')
