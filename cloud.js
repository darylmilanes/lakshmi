import config from './config.js'
export async function connect(ready){
 const sdk=name=>import('https://www.gstatic.com/firebasejs/10.14.1/firebase-'+name+'.js')
 const [base,a,f]=await Promise.all(['app','auth','firestore'].map(sdk))
 const app=base.initializeApp(config), auth=a.getAuth(app), db=f.getFirestore(app)
 const events=f.collection(db,'events'),head=f.doc(db,'books/main')
 const api={
 login:(email,password)=>a.signInWithEmailAndPassword(auth,email,password),
 reset:email=>a.sendPasswordResetEmail(auth,email),
 logout:()=>a.signOut(auth),
 watch:(cb,fail)=>f.onSnapshot(f.query(events,f.orderBy('seq')),{includeMetadataChanges:true},s=>{
 if(!s.metadata.hasPendingWrites&&!s.metadata.fromCache)cb(s.docs.map(d=>({...d.data(),id:d.id,at:d.data().at.toMillis()})))
 },fail),
 append:(event,n)=>f.runTransaction(db,async t=>{
 const h=await t.get(head)
 if((h.data()?.seq||0)!==n)throw Error('Records changed. Review and retry.')
 const ref=f.doc(events),seq=n+1
 t.set(ref,{...event,seq,at:f.serverTimestamp()})
 t.set(head,{seq,last:ref.id})
 })
 }
 a.onAuthStateChanged(auth,user=>ready(user,api))
 return api
}
