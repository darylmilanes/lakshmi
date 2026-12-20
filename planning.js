import {bounds,financials,within} from './finance.js'

export function planKey(d){
 const p=bounds(d.frequency,d.date)
 return JSON.stringify([p.from,p.to,d.metric,d.expense||''])
}
export function measures(s,day){
 const cache=new Map(),out=[]
 for(const d of Object.values(s.targets||{})){
  const p=bounds(d.frequency,d.date)
  if(!within(day,p))continue
  const end=day<p.to?day:p.to
  if(!cache.has(p.from))cache.set(p.from,financials(s,p.from,end))
  const f=cache.get(p.from)
  const expense=d.metric==='Expense budget',margin=d.metric==='Minimum gross margin'
  const actual=expense?f.accounts.find(a=>a.key===d.expense)?.change:
   margin?(f.revenue>0?Math.round(10000*f.gross/f.revenue):null):
   d.metric==='Cash reserve'?f.cash:f.revenue
  const target=Math.round(+d.amount*100)
  const gap=actual==null?null:expense?target-actual:actual-target
  out.push({d,p,target,actual,gap,margin})
 }
 return out
}
