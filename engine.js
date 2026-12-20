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
const types=['Administrator','Business','Contributor','Responsibility','Financial account','Sales channel','Settings','Policy','Exception','Journal']
function enact(s,e){
 const d=e.data
 if(e.kind==='Policy'){
 check(types.includes(d.target)&&!['Policy','Exception','Administrator'].includes(d.target))
 check(/^\d+$/.test(d.count)&&+d.count<=Object.keys(s.admins).length-1&&Number.isFinite(+d.threshold)&&+d.threshold>=0)
 s.policies[d.target]=d
 }else if(e.kind==='Exception'){
 check(Object.hasOwn(s.admins,d.absent)&&valid(d.reason)&&Date.parse(d.until)>e.at,'Check the exception dates')
 s.exceptions[d.absent]=d
 }else change(s,e)
}
function validate(s,e){
 check(types.includes(e.kind)&&e.data&&typeof e.data==='object')
 const copy={...s,records:{...s.records},admins:{...s.admins},policies:{...s.policies},exceptions:{...s.exceptions}}
 enact(copy,e)
}
function voters(s,e){
 const d=e.data,policy=s.policies[e.kind]
 const others=Object.keys(s.admins).filter(a=>a!==e.actor&&a!==d.beneficiary&&a!==d.admin&&a!==d.uid)
 const eligible=others.filter(a=>!(Date.parse(s.exceptions[a]?.until)>e.at)&&!(e.kind==='Exception'&&d.absent===a))
 const amount=+(d.amount??d.capital??0)
 let required=policy&&amount>=+policy.threshold&&+policy.count?+policy.count:eligible.length
 check(eligible.length>=required&&required>0,'No eligible quorum. Check beneficiaries and policy.')
 if(others.length!==eligible.length)check(eligible.length>=2,'An exception needs at least two independent approvals')
 return {eligible,required}
}
export function apply(s,e){
 const {actor,kind,data:d}=e
 check(valid(actor)&&!(actor in Object.prototype))
 if(!s.name){
 check(kind==='Setup'&&valid(d.name)&&valid(d.person)&&/^[A-Z]{3}$/.test(d.currency))
 s.name=d.name;s.currency=d.currency;s.admins[actor]=d.person;return
 }
 check(Object.hasOwn(s.admins,actor),'Active administrator required')
 if(kind==='Vote'||kind==='Reminder'){
 const r=s.requests[d.id]
 check(r?.state==='Pending','No longer pending')
 if(kind==='Reminder'){check(actor===r.actor);r.followup=e.at;return}
 const {eligible,required}=voters(s,{...r,at:e.at})
 check(eligible.includes(actor)&&!r.votes.includes(actor),'Not eligible to vote')
 if(d.decision==='Reject'){
 check(valid(d.reason),'Reason required')
 r.reason=d.reason;r.state='Rejected';return
 }
 check(d.decision==='Approve')
 const votes=[...r.votes,actor]
 if(votes.filter(a=>eligible.includes(a)).length>=required){
 enact(s,{...r,at:e.at})
 r.state='Approved'
 for(const x of Object.values(s.requests)){
 if(x.state!=='Pending')continue
 if(['Administrator','Policy'].includes(r.kind)||x.kind===r.kind&&r.data.key&&x.data.key===r.data.key)x.state='Needs review'
 }
 }
 r.votes=votes;r.required=required
 return
 }
 validate(s,e)
 if(Object.keys(s.admins).length===1&&kind==='Administrator'&&d.status==='Active'&&d.uid!==actor&&!s.started){
 enact(s,e);s.started=true;return
 }
 check(kind!=='Exception'||d.absent!==actor)
 const rules=voters(s,e)
 s.requests[e.id]={...e,...rules,state:'Pending',votes:[]}
}
export function replay(events){
 const s={admins:{},records:{},requests:{},exceptions:{},policies:{},audit:[]}
 for(const e of events){
 try{apply(s,e);s.audit.push(e)}catch{s.audit.push({...e,invalid:true})}
 }
 return s
}
