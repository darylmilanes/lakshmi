import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,replay} from './engine.js'
import {financials,report,reports,reconcile,bounds,closeChecks} from './finance.js'
import {csv} from './export.js'
function book(){
 const s=replay([])
 s.name='Test';s.currency='PHP';s.admins={a:'A',b:'B',c:'C'}
 s.records.Account={}
 for(const [key,type] of Object.entries({cash:'Asset',income:'Revenue',cost:'Expense',equity:'Equity',owed:'Liability'}))s.records.Account[key]={key,type,name:key,code:key}
 s.records['Financial account']={bank:{key:'bank',name:'Bank'}}
 s.funds={bank:'cash'}
 let seq=0
 function event(kind,data,actor='a'){
  const id='ref'+(++seq)
  apply(s,{id,seq,kind,data,actor,at:Date.now()})
  return id
 }
 function submit(kind,data){
  const id=event(kind,data)
  for(const a of s.requests[id].eligible)event('Vote',{id,decision:'Approve'},a)
  return id
 }
 const date='2027-01-12'
 submit('Opening balance',{financial:'bank',date:'2026-12-31',name:'Start',equity:'equity',amount:'100'})
 submit('Deposit',{financial:'bank',date,name:'Sale',offset:'income',amount:'60'})
 submit('Expense',{financial:'bank',date,name:'Rent',expense:'cost',amount:'10'})
 return {s,submit,event,date}
}
test('report tie-outs and CSV',()=>{
 const {s}=book(),f=financials(s,'2027-01-01','2027-01-31')
 assert.equal(f.profit,5000);assert.equal(f.cash,15000);assert.equal(f.startCash,10000)
 assert.equal(f.assets,f.equity+f.earnings+f.liabilities)
 const tb=report(s,reports[3],'','2027-01-31').at(-1)
 assert.equal(tb[1],tb[2]);assert.match(csv([tb]),/160.00/)
 assert.equal(financials(s,'','2026-12-31').cash,10000)
})
test('bank timing difference, count shortage and one-time adjustment',()=>{
 const {s,submit,date}=book()
 const input={name:'Statement',date,financial:'bank',pending:[s.entries[2].id],actual:'160'}
 function rec(kind,d){
  const {book,variance,transit}=reconcile(s,d)
  return submit(kind,{...d,book,variance,transit,amount:(Math.abs(variance)/100).toFixed(2)})
 }
 rec('Bank reconciliation',input)
 assert.equal(s.reviews.bank.remaining,0)
 const review=rec('Weekly cash count',{...input,name:'Count',actual:'149',pending:[]})
 const adjust={date,name:'Fix',review,offset:'cost',amount:'1'}
 submit('Adjust variance',adjust)
 assert.equal(financials(s).cash,14900)
 assert.throws(()=>submit('Adjust variance',{...adjust,name:'Repeat'}))
})
test('overlapping locks and independent approvals to reopen',()=>{
 const {s,submit,date,event}=book()
 const close=frequency=>submit('Close period',{frequency,name:frequency,date,reason:'Checked',...closeChecks(s,bounds(frequency,date))})
 const m=close('Monthly'),q=close('Quarterly'),y=close('Annual')
 const entry=()=>submit('Deposit',{date,name:'Later',financial:'bank',amount:'5',offset:'income'})
 for(const id of [m,q,y]){
  assert.throws(entry,/locked/)
  const ref=event('Reopen period',{date,periodId:id,name:id,reason:'Revisit'})
  event('Vote',{id:ref,decision:'Approve'},'b')
  assert.throws(entry,/locked/)
  event('Vote',{id:ref,decision:'Approve'},'c')
 }
 entry()
 assert.equal(financials(s).cash,15500)
})
import {simulate,participant} from './finance.js'
test('profit simulation, beneficiary exclusion, cash and reinvestment',()=>{
 const {s,submit,date,event}=book()
 s.records.Contributor={p:{key:'p',name:'P',profit:'60',admin:'b'},q:{key:'q',name:'Q',profit:'40'}}
 const p=bounds('Monthly',date)
 const periodId=submit('Close period',{date,name:'Jan',frequency:'Monthly',reason:'Checked',...closeChecks(s,p)})
 const plan=simulate(s,p,'20')
 assert.equal(plan.kept,1000);assert.equal(plan.pool,4000)
 const data={date:'2027-02-01',contributor:'p',beneficiary:'b'}
 const request={...data,name:'Allocate',periodId,reserve:'20',snapshot:JSON.stringify(plan),amount:'24',equity:'equity',payable:'owed'}
 const allocation=event('Profit allocation',request)
 assert.throws(()=>event('Vote',{id:allocation,decision:'Approve'},'b'))
 event('Vote',{id:allocation,decision:'Approve'},'c')
 assert.throws(()=>submit('Profit allocation',{...request,name:'Repeat'}))
 submit('Distribution payment',{...data,name:'Paid',allocation,financial:'bank',amount:'15'})
 submit('Reinvest',{...data,name:'Roll',allocation,equity:'equity',amount:'9'})
 assert.equal(s.allocations[allocation].remaining,0)
 assert.equal(participant(s,'p','','2027-12-31').at(-2)[1],0)
 assert.equal(financials(s).cash,13500)
 assert.equal(financials(s).profit,5000)
})
import {upcoming,recurringDate} from './planning.js'
test('month end schedule, duplicate prevention and atomic batch voting',()=>{
 const {s,submit,event}=book()
 const recurring=submit('Recurring transaction',{name:'Rent plan',date:'2027-01-31',cadence:'Monthly',activity:'Expense',financial:'bank',offset:'cost',amount:'5'})
 assert.equal(recurringDate('2028-01-31','Monthly',1),'2028-02-29')
 const d={name:'First',expense:'cost',amount:'5',date:'2027-01-31',financial:'bank',recurring}
 const one=event('Expense',d)
 assert.throws(()=>event('Expense',d))
 assert.equal(upcoming(s,'2027-03-01')[0].date,'2027-02-28')
 const two=event('Deposit',{name:'Second',date:d.date,financial:'bank',amount:'9',offset:'income'})
 assert.throws(()=>event('Batch approval',{ids:[one,'missing']},'b'))
 assert.equal(s.requests[one].votes.length,0)
 for(const a of ['b','c'])event('Batch approval',{ids:[one,two]},a)
 assert.equal(financials(s).cash,15400)
})
import {archive,recover} from './backup.js'
test('encrypted backup restores validated events and rejects a wrong passphrase',async()=>{
 const events=[{kind:'Setup',data:{name:'Books',currency:'PHP',person:'Tester'},actor:'a',id:'first',seq:1,at:1}]
 const file=await archive(events,'sample password')
 const bytes=await file.arrayBuffer()
 assert.equal((await recover(bytes,'sample password')).state.name,'Books')
 await assert.rejects(recover(bytes,'wrong password'))
})
import {extend} from './engine.js'
test('incremental sync rejects missing positions before mutating the books',()=>{
 const e={kind:'Setup',data:{name:'Books',currency:'PHP',person:'Tester'},actor:'a',id:'first',seq:1,at:1}
 const state=replay([])
 assert.throws(()=>extend(state,[e,{...e,seq:3}]))
 assert.equal(state.audit.length,0)
 extend(state,[e]);assert.deepEqual(state,replay([e]))
 assert.throws(()=>extend(state,[e]))
})
