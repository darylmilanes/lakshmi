import config,{postingURL} from './config.js'
export async function connect(ready){
 const sdk=name=>import('https://www.gstatic.com/firebasejs/10.14.1/firebase-'+name+'.js')
 const [base,a,f]=await Promise.all(['app','auth','firestore'].map(sdk))
 const app=base.initializeApp(config), auth=a.getAuth(app), db=f.getFirestore(app)
 const events=f.collection(db,'events'),head=f.doc(db,'books/main')
 const api={
 login:(email,password)=>a.signInWithEmailAndPassword(auth,email,password),
 reset:email=>a.sendPasswordResetEmail(auth,email),
 logout:()=>a.signOut(auth),
 watch:(cb,fail)=>{
  let count=0,initial=true,previous=''
  return f.onSnapshot(f.query(events,f.orderBy('seq')),{includeMetadataChanges:true},snap=>{
   if(snap.metadata.hasPendingWrites||snap.metadata.fromCache)return
   try{
    const docs=snap.docs
    if(!initial&&(docs.length<count||(count&&docs[count-1].id!==previous)))throw Error('Stream changed. Sign in again.')
    if(!initial&&docs.length===count)return
    const added=docs.slice(count).map((doc,i)=>{
     const data=doc.data()
     if(data.seq!==count+i+1)throw Error('Missing history. Sync paused.')
     return {...data,id:doc.id,at:data.at.toMillis()}
    })
    cb(added,initial);initial=false;count=docs.length;previous=docs[count-1]?.id
   }catch(err){fail(err)}
  },fail)
 },
 append:async(event,n)=>{
 if(postingURL){
  const url=new URL(postingURL)
  if(url.protocol!=='https:'||url.pathname!=='/post')throw Error('Check the HTTPS posting endpoint')
  const token=await auth.currentUser.getIdToken()
  const res=await fetch(url,{method:'POST',redirect:'error',credentials:'omit',
   headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
   body:JSON.stringify({kind:event.kind,data:event.data,expected:n})})
  if(res.status!==204)throw Error('Posting refused. Check access and refresh the books.')
  return
 }
 return f.runTransaction(db,async t=>{
 const h=await t.get(head)
 if((h.data()?.seq||0)!==n)throw Error('Records changed. Review and retry.')
 const ref=f.doc(events),seq=n+1
 t.set(ref,{...event,seq,at:f.serverTimestamp()})
 t.set(head,{seq,last:ref.id})
 })
 }
 }
 a.onAuthStateChanged(auth,user=>ready(user,api))
 return api
}
