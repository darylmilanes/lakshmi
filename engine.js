export const check=(ok,message='Invalid entry')=>{if(!ok)throw Error(message)}
export const valid=s=>typeof s==='string'&&!!s.trim()&&s.length<=150
export function change(s,{kind,data:d}){
 check(valid(d.name),'Name required')
 if(kind==='Administrator'){
 check(/^[A-Za-z0-9_-]{1,128}$/.test(d.uid)&&!(d.uid in Object.prototype),'Invalid user ID')
 if(d.status==='Remove'){check(Object.keys(s.admins).length>1);delete s.admins[d.uid]}
 else s.admins[d.uid]=d.name
 }else{
 check(['Business','Contributor','Responsibility','Financial account','Sales channel','Settings'].includes(kind)&&valid(d.key)&&!(d.key in Object.prototype))
 const list={...s.records[kind],[d.key]:d}
 if(kind==='Contributor'){
 check(Number.isFinite(+d.capital)&&+d.capital>=0)
 for(const k of ['ownership','profit','loss'])check(+d[k]>=0&&Object.values(list).reduce((a,x)=>a+Math.round(+x[k]*100),0)<=10000,k+' exceeds 100%')
 }
 if(kind==='Business')s.name=d.name
 s.records[kind]=list
 }
}
export function apply(s,e){
 const {actor,kind,data}=e
 check(valid(actor)&&!(actor in Object.prototype))
 if(!s.name){
 check(kind==='Setup'&&valid(data.name)&&valid(data.person)&&/^[A-Z]{3}$/.test(data.currency))
 s.name=data.name;s.currency=data.currency;s.admins[actor]=data.person
 }else{
 check(Object.hasOwn(s.admins,actor),'Active administrator required')
 change(s,e)
 }
}
export function replay(events){
 let s={records:{},admins:{},audit:[]}
 for(const e of events){
 try{apply(s,e);s.audit.push(e)}catch{s.audit.push({...e,invalid:true})}
 }
 return s
}
