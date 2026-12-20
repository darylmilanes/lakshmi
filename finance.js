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
export const reports=['Income statement','Balance sheet','Cash flow','Trial balance','Subsidiary ledgers']
export function report(s,title,from,to){
 const f=financials(s,from,to)
 const vals=(type,sign=1)=>f.accounts.filter(a=>a.type===type).map(a=>[a.code+' '+a.name,sign*(['Asset','Liability','Equity'].includes(type)?a.end:a.change)])
 if(title===reports[0])return [['Account','Amount'],...vals('Revenue',-1),['Net sales',f.revenue],...vals('Cost of sales'),['Gross profit',f.gross],...vals('Expense'),['Net profit',f.profit]]
 if(title===reports[1])return [['Account','Ending balance'],...vals('Asset'),['Assets',f.assets],...vals('Liability',-1),['Liabilities',f.liabilities],...vals('Equity',-1),['Accumulated earnings',f.earnings],['Equity incl. earnings',f.equity+f.earnings],['Liabilities + equity',f.liabilities+f.equity+f.earnings]]
 if(title===reports[2]){
  const out=[['Cash activity','Inflow / (outflow)'],['Beginning cash',f.startCash]]
  const byType=new Map()
  for(const {j,net,kind} of f.flows){
   const group=['Contribution','Distribution payment'].includes(kind)?'Financing':['Journal','Deposit','Withdrawal','Opening balance'].includes(kind)?'Opening / unclassified':'Operating'
   if(!byType.has(group))byType.set(group,[])
   byType.get(group).push([j.date+' '+j.name,net])
  }
  for(const [label,list] of byType)out.push(...list,[label,sum(list.map(l=>l[1]))])
  return [...out,['Net movement',f.cash-f.startCash],['Ending cash',f.cash]]
 }
 if(title===reports[3]){
  const list=f.accounts.map(a=>[a.code+' '+a.name,Math.max(a.end,0),Math.max(-a.end,0)])
  return [['Account','Debit','Credit'],...list,['Totals',sum(list.map(l=>l[1])),sum(list.map(l=>l[2]))]]
 }
 const sub=new Map()
 const ref=new Map((s.operations||[]).map(o=>[o.id,o]))
 for(const o of s.operations||[]){
  const d=o.data
  if(d.date>to)continue
  const link=d.bill||d.claim||d.advanceId||d.order||d.allocation
  const origin=ref.get(link)||o,r=origin.data
  const key=origin.kind
  if(!['Credit purchase','Reimbursement claim','Cash advance','Online order','Contribution','Profit allocation'].includes(key))continue
  const id=r.supplier||r.contributor||r.channel
  const name=s.records.Supplier?.[id]?.name||s.records.Contributor?.[id]?.name||s.records['Sales channel']?.[id]?.name||s.admins[r.beneficiary]||''
  const label=key+' · '+name+' · '+r.name
  const value=Math.round(+d.amount*100)*(link&&o.kind!=='Repay platform'?-1:1)
  if(!sub.has(label))sub.set(label,[0,0])
  sub.get(label)[d.date<from?0:1]+=value
 }
 return [['Item','Opening','Change','Ending'],...[...sub].map(([label,[a,b]])=>[label,a,b,a+b])]
}

export function cashLines(s,financial,date){
 const asset=s.funds?.[financial]
 return s.entries.filter(j=>j.date<=date).map(j=>({id:j.id,date:j.date,name:j.name,
  value:sum(j.lines.filter(l=>l.account===asset).map(delta))})).filter(l=>l.value)
}
export function reconcile(s,d){
 const lines=cashLines(s,d.financial,d.date)
 const book=sum(lines.map(l=>l.value))
 const pending=lines.filter(l=>d.pending.includes(l.id))
 const transit=sum(pending.map(l=>l.value))
 const actual=Math.round(Number(d.actual)*100)
 return {actual,book,transit,variance:actual+transit-book,valid:pending.length===d.pending.length}
}

export function bounds(frequency,date){
 const width={Monthly:1,Quarterly:3,Annual:12}[frequency]
 if(!width||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Choose a period')
 const year=date.slice(0,4),month=Math.floor((Number(date.slice(5,7))-1)/width)*width
 const from=year+'-'+String(month+1).padStart(2,'0')+'-01'
 return {from,to:new Date(Date.UTC(+year,month+width,0)).toISOString().slice(0,10)}
}
export const within=(date,p)=>date>=p.from&&date<=p.to
export function closeChecks(s,p){
 const waiting=Object.values(s.requests||{}).filter(r=>r.state==='Pending'&&within(r.data.date,p)&&!['Close period','Reopen period'].includes(r.kind))
 const unresolved=Object.values(s.reviews||{}).filter(r=>r.remaining&&within(r.date,p))
 const entries=s.entries.filter(j=>within(j.date,p))
 return {waiting:waiting.length,unresolved:unresolved.length,entries:entries.length,last:entries.at(-1)?.id||''}
}

// Percentage inputs use basis points. Allocate residual cents by largest remainder.
export function simulate(s,p,reserve){
 if(!p||!/^\d+(\.\d{1,2})?$/.test(String(reserve))||+reserve>100)throw Error('Select a period and reserve from 0 to 100%')
 const f=financials(s,p.from,p.to)
 const profit=f.profit
 const kept=Math.round(Math.max(0,profit)*Math.round(+reserve*100)/10000)
 const pool=Math.max(0,profit)-kept
 const shares=Object.values(s.records.Contributor||{}).map(c=>{
  const bp=Math.round(+c.profit*100)
  const raw=BigInt(bp)*BigInt(pool)
  return {id:c.key,name:c.name,admin:c.admin||'',bp,amount:Number(raw/10000n),remainder:Number(raw%10000n)}
 })
 if(sum(shares.map(a=>a.bp))!==10000)throw Error('Contributor profit shares must total 100%')
 shares.sort((a,b)=>b.remainder-a.remainder||(a.id<b.id?-1:1))
 const extra=pool-sum(shares.map(a=>a.amount))
 for(let i=0;i<extra;i++)shares[i].amount++
 return {from:p.from,to:p.to,profit,kept,pool,reserve:String(reserve),shares}
}
export function participant(s,id,from,to){
 const out=[['Date and reference','Capital','Allocated','Paid','Reinvested']]
 const totals=[0,0,0,0]
 const labels=['Contribution','Profit allocation','Distribution payment','Reinvest']
 for(const o of (s.operations||[]).slice().sort((a,b)=>a.data.date.localeCompare(b.data.date))){
  const d=o.data,col=labels.indexOf(o.kind)
  if(d.date>to||col<0||d.contributor!==id)continue
  const n=Math.round(+d.amount*100)
  totals[col]+=n
  if(d.date>=from)out.push([d.date+' · '+d.name,...totals.map((_,i)=>i===col?n:0)])
 }
 out.push(['Lifetime through '+to,...totals],['Unpaid',totals[1]-totals[2]-totals[3]],['Capital incl. reinvestment',totals[0]+totals[3]])
 return out
}
