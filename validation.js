import {apply,check,extend,replay,totals} from './engine.js'
import {financials} from './finance.js'

export function verifyBooks(s){
 check(!s.audit.some(e=>e.invalid),'Review ignored history before posting')
 const numbers=new Set()
 for(const j of s.entries){
  check(!numbers.has(j.number),'Duplicate journal number')
  numbers.add(j.number)
  check(totals(s,j)===Math.round(+j.amount*100),'Journal amount mismatch')
 }
 const f=financials(s)
 check(f.accounts.every(a=>[a.opening,a.end,a.dr,a.cr].every(Number.isSafeInteger)),'Ledger precision exceeded')
 check(f.assets===f.liabilities+f.equity+f.earnings,'Balance sheet mismatch')
 check(f.accounts.reduce((n,a)=>n+a.end,0)===0,'Trial balance mismatch')
 const stock=Object.values(s.stock||{})
 check(stock.every(x=>x.quantity>=0&&x.value>=0)&&stock.reduce((n,x)=>n+x.value,0)===f.inventory,'Inventory mismatch')
 return f
}
function plain(x,depth=0){
 check(depth<10,'Invalid nesting')
 if(x===null||typeof x==='boolean'||typeof x==='string'||Number.isFinite(x))return
 check(typeof x==='object')
 for(const [k,v] of Object.entries(x)){
  check(!['__proto__','constructor','prototype'].includes(k))
  plain(v,depth+1)
 }
}
export function validateAppend(previous,candidate){
 plain(candidate.data)
 check(typeof candidate.kind==='string'&&candidate.kind.length<=60)
 check(candidate.seq===previous.length+1,'Refresh stale history')
 const s=extend(replay([]),previous)
 check(!s.audit.some(e=>e.invalid),'Invalid prior history')
 apply(s,candidate)
 verifyBooks(s)
 return s
}
