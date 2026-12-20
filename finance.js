const sum=xs=>xs.reduce((a,b)=>a+b,0)
export const delta=l=>Math.round(Number(l.debit||0)*100)-Math.round(Number(l.credit||0)*100)
export function financials(s,from='',to='9999-12-31'){
 const accounts=Object.values(s.records.Account||{}).sort((a,b)=>a.code.localeCompare(b.code)).map(a=>({...a,opening:0,dr:0,cr:0}))
 const index=new Map(accounts.map(a=>[a.key,a]))
 const cashIds=new Set(Object.values(s.funds||{}))
 const months={},flows=[]
 const operations=new Map((s.operations||[]).map(o=>[o.id,o]))
 for(const j of s.entries){
  if(j.date>to)continue
  let net=0
  for(const l of j.lines){
   const a=index.get(l.account),n=delta(l)
   if(j.date<from){a.opening+=n;continue}
   if(n>0)a.dr+=n
   else a.cr-=n
   if(cashIds.has(a.key))net+=n
   if(a.type==='Revenue'){
    const month=j.date.slice(0,7)
    months[month]=(months[month]||0)-n
   }
  }
  if(net)flows.push({j,net,kind:operations.get(j.id)?.kind||'Journal'})
 }
 for(const a of accounts){a.change=a.dr-a.cr;a.end=a.opening+a.change}
 const group=(type,field='change')=>sum(accounts.filter(a=>a.type===type).map(a=>a[field]))
 const revenue=-group('Revenue'),cost=group('Cost of sales'),expenses=group('Expense')
 const income=field=>-sum(['Revenue','Cost of sales','Expense'].map(type=>group(type,field)))
 const funds=accounts.filter(a=>cashIds.has(a.key))
 const inventory=sum((s.operations||[]).filter(o=>o.data.date<=to).flatMap(o=>o.movements.map(m=>m.value)))
 return {accounts,flows,months,funds,revenue,cost,expenses,inventory,gross:revenue-cost,profit:income('change'),
 cash:sum(funds.map(a=>a.end)),startCash:sum(funds.map(a=>a.opening)),assets:group('Asset','end'),
 liabilities:-group('Liability','end'),equity:-group('Equity','end'),earnings:income('end')}
}
