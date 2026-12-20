import {within} from './finance.js'
import {operate,kinds} from './ops.js'
export const check=(ok,message='Invalid entry')=>{if(!ok)throw Error(message)}
export const valid=s=>typeof s==='string'&&!!s.trim()&&s.length<=150
export function change(s,{kind,data:d}){
 check(valid(d.name),'Name required')
 if(kind==='Administrator'){
 check(['Remove','Active'].includes(d.status)&&typeof d.uid==='string')
 check(/^[A-Za-z0-9_-]{1,128}$/.test(d.uid)&&!(d.uid in Object.prototype),'Invalid user ID')
 if(d.status==='Remove'){check(Object.keys(s.admins).length>1);delete s.admins[d.uid]}
 else s.admins[d.uid]=d.name
 }else{
 check(['Business','Contributor','Responsibility','Financial account','Sales channel','Settings','Account'].includes(kind)&&valid(d.key)&&!(d.key in Object.prototype))
 if(kind==='Account'){check(['Asset','Liability','Equity','Revenue','Cost of sales','Expense'].includes(d.type)&&valid(d.code));check(/^[A-Za-z0-9-]{1,18}$/.test(d.code)&&!Object.values(s.records.Account||{}).some(a=>a.key!==d.key&&a.code===d.code),'Use a unique account code');const old=s.records.Account?.[d.key];if(old&&s.entries.some(j=>j.lines.some(l=>l.account===d.key)))check(old.type===d.type&&old.code===d.code,'Posted account codes and types are locked')}
 const list={...s.records[kind],[d.key]:d}
 if(kind==='Contributor'){
 check(Number.isFinite(+d.capital)&&+d.capital>=0)
 for(const k of ['ownership','profit','loss'])check(+d[k]>=0&&Object.values(list).reduce((a,x)=>a+Math.round(+x[k]*100),0)<=10000,k+' exceeds 100%')
 }
 if(kind==='Business')s.name=d.name
 s.records[kind]=list
 }
}
const types=()=>[...kinds(),'Administrator','Business','Contributor','Responsibility','Financial account','Sales channel','Settings','Policy','Exception','Account','Journal']
function enact(s,e){
 if(e.data.date&&!['Close period','Reopen period'].includes(e.kind))check(!Object.values(s.closed||{}).some(p=>within(e.data.date,p)),'Period locked. Request reopening first.')
 if(kinds().includes(e.kind))return operate(s,e)
 const d=e.data
 if(e.kind==='Journal'){
 const total=totals(s,d)
 check(total===cents(d.amount),'Journal total mismatch')
 s.entries.push({...d,id:e.id,number:'JE-'+d.date.slice(0,4)+'-'+String(e.seq).padStart(6,'0')})
 }else if(e.kind==='Policy'){
 check(types().includes(d.target)&&!['Policy','Exception','Administrator'].includes(d.target))
 check(/^\d+$/.test(d.count)&&+d.count<=Object.keys(s.admins).length-1&&Number.isFinite(+d.threshold)&&+d.threshold>=0)
 s.policies[d.target]=d
 }else if(e.kind==='Exception'){
 check(Object.hasOwn(s.admins,d.absent)&&valid(d.reason)&&Date.parse(d.until)>e.at,'Check the exception dates')
 s.exceptions[d.absent]=d
 }else change(s,e)
}
function validate(s,e){
 check(typeof e.data?.name==='string'||e.kind==='Price'||e.kind==='Policy'||e.kind==='Exception')
 check(types().includes(e.kind)&&e.data&&typeof e.data==='object')
 const copy={...s,entries:[...s.entries],records:{...s.records},admins:{...s.admins},policies:{...s.policies},exceptions:{...s.exceptions}}
 enact(copy,e)
}
export function eligibleNow(s,e,uid){
 try{return voters(s,{...e,at:Date.now()}).eligible.includes(uid)}catch{return false}
}
function voters(s,e){
 const d=e.data,policy=s.policies[e.kind]
 const exclude=new Set([e.actor])
 if(e.kind==='Administrator')exclude.add(d.uid)
 if(['Contributor','Responsibility'].includes(e.kind))exclude.add(d.admin)
 if(['Contribution','Withdrawal','Journal','Reimbursement claim','Reimburse','Cash advance','Liquidate advance','Return advance','Profit allocation','Reinvest','Distribution payment'].includes(e.kind))exclude.add(d.beneficiary)
 const others=Object.keys(s.admins).filter(a=>!exclude.has(a))
 const eligible=others.filter(a=>!(Date.parse(s.exceptions[a]?.until)>e.at)&&!(e.kind==='Exception'&&d.absent===a))
 const amount=e.kind==='Contributor'?+d.capital:+(d.amount??0)
 let required=policy&&amount>=+policy.threshold&&+policy.count?+policy.count:eligible.length
 check(eligible.length>=required&&required>0,'No eligible quorum. Check beneficiaries and policy.')
 if(others.length!==eligible.length){required=Math.max(2,required);check(eligible.length>=2,'An exception needs at least two independent approvals')}
 return {eligible,required}
}
export function apply(s,e){
 const {actor,kind,data:d}=e
 check(typeof kind==='string'&&d&&typeof d==='object'&&!Array.isArray(d))
 check(valid(e.id)&&!(e.id in Object.prototype)&&Number.isFinite(e.at),'Invalid event identity')
 check(valid(actor)&&!(actor in Object.prototype))
 if(!s.name){
 check(kind==='Setup'&&valid(d.name)&&valid(d.person)&&/^[A-Z]{3}$/.test(d.currency))
 s.name=d.name;s.currency=d.currency;s.admins[actor]=d.person;return
 }
 check(Object.hasOwn(s.admins,actor),'Active administrator required')
 if(kind==='Batch approval'){
  check(Array.isArray(d.ids)&&d.ids.length&&d.ids.length<=30&&new Set(d.ids).size===d.ids.length,'Select 1–30 distinct requests')
  const next=structuredClone(s)
  for(const id of d.ids){
   const r=next.requests[id]
   check(r&&['Expense','Deposit','Cash purchase','Installment','Individual sale','Consolidated sale','Online order'].includes(r.kind),'Select routine transactions only')
   apply(next,{...e,kind:'Vote',data:{id,decision:'Approve'}})
  }
  Object.assign(s,next);return
 }
 if(kind==='Vote'||kind==='Reminder'){
 const r=Object.hasOwn(s.requests,d.id)?s.requests[d.id]:null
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
 if(d.recurring){
  const rule=s.schedules?.[d.recurring]
  check(rule&&!rule.cancelled&&rule.activity===kind&&rule.amount===d.amount&&rule.financial===d.financial&&rule.offset===(d.expense||d.offset),'Schedule changed')
  check(!Object.values(s.requests).some(r=>r.data.recurring===d.recurring&&r.data.date===d.date&&['Approved','Pending'].includes(r.state)),'Occurrence already submitted')
 }
 if(Object.keys(s.admins).length===1&&kind==='Administrator'&&d.status==='Active'&&d.uid!==actor&&!s.started){
 enact(s,e);s.started=true;return
 }
 check(kind!=='Exception'||d.absent!==actor)
 if(kind==='Journal')check(!d.beneficiary||Object.hasOwn(s.admins,d.beneficiary),'Choose an active beneficiary')
 const rules=voters(s,e)
 s.requests[e.id]={...e,...rules,state:'Pending',votes:[]}
}
export function replay(events){
 const s={entries:[],admins:{},records:{},requests:{},exceptions:{},policies:{},audit:[]}
 for(const e of events){
 try{apply(s,e);s.audit.push(e)}catch{s.audit.push({...e,invalid:true})}
 }
 return s
}
export function cents(x){
 check(/^\d{1,12}(\.\d{1,2})?$/.test(String(x||'0')),'Enter a nonnegative amount with up to two decimals')
 return Math.round(Number(x||0)*100)
}
export function totals(s,d){
 check(valid(d.name)&&typeof d.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(d.date)&&new Date(d.date).toISOString().slice(0,10)===d.date,'Check date and description')
 let dr=0,cr=0
 const accounts=new Set()
 for(const l of d.lines){
 check(valid(l.account)&&Object.hasOwn(s.records.Account||{},l.account),'Choose an approved account')
 accounts.add(l.account)
 const debit=cents(l.debit),credit=cents(l.credit)
 check((debit>0)!==(credit>0),'Enter a debit or credit on each line')
 dr+=debit;cr+=credit
 }
 check(dr===cr&&dr>0&&Number.isSafeInteger(dr)&&accounts.size>=2,'Use at least two accounts with equal debits and credits')
 return dr
}

// The server stream is immutable. Only verified, contiguous additions may extend a live state.
export function extend(state,events){
 let expected=state.audit.length
 for(const e of events)check(e.seq===++expected,'Sync gap. Refresh before proceeding.')
 for(const e of events){
  try{apply(state,e);state.audit.push(e)}catch{state.audit.push({...e,invalid:true})}
 }
 return state
}
