import {planKey} from './planning.js'
import {financials,simulate,reconcile,bounds,closeChecks} from './finance.js'
import {check,cents,valid,totals} from './engine.js'

export const catalog={
 Supplier:['name','contact','notes'],
 Product:['sku','name','barcode','brand','variation','unit','pack','conversion','supplier','price','minimum'],
 Price:['sku','channel','price']
}
export const forms={}
export const kinds=()=>[...Object.keys(catalog),'CSV import',...Object.keys(forms)]
export const rows=(s,k)=>Object.values(s.records[k]||{})
export const options=(s,k)=>rows(s,k).map(r=>[r.key,r.name])
export const product=(s,sku)=>rows(s,'Product').find(p=>p.sku===sku)
export const price=(s,sku,channel)=>rows(s,'Price').find(p=>p.sku===sku&&p.channel===channel)?.price??product(s,sku)?.price
const integer=(v,min=1)=>{check(/^\d+$/.test(String(v))&&Number.isSafeInteger(+v)&&+v>=min,'Invalid quantity or conversion');return +v}
const idOK=x=>valid(x)&&!(x in Object.prototype)
const lookup=(s,k,id)=>{const r=rows(s,k).find(x=>x.key===id);check(r,'Choose an existing '+k);return r}
function saveRecord(s,k,d){
 check(idOK(d.key)&&catalog[k].every(f=>typeof d[f]==='string'&&d[f].length<=150),'Missing or oversized field')
 const old=s.records[k]?.[d.key]
 const rest=rows(s,k).filter(r=>r.key!==d.key)
 if(k!=='Price')check(valid(d.name),'Name required')
 if(k==='Supplier')check(!rest.some(r=>r.name.toLowerCase()===d.name.toLowerCase()),'Duplicate supplier')
 if(k==='Product'){
  check(valid(d.sku)&&valid(d.unit)&&(!old||old.sku===d.sku&&old.unit===d.unit),'SKU and base unit required and locked after creation')
  check(!rest.some(r=>r.sku.toLowerCase()===d.sku.toLowerCase()||d.barcode&&r.barcode===d.barcode),'Duplicate SKU or barcode')
  if(d.supplier)lookup(s,'Supplier',d.supplier)
  integer(d.conversion);integer(d.minimum,0)
 }
 if(k==='Price'){
  check(product(s,d.sku),'Unknown SKU');lookup(s,'Sales channel',d.channel)
  check(!rest.some(r=>r.sku===d.sku&&r.channel===d.channel),'Duplicate channel price')
 }
 if(k!=='Supplier'){check(valid(d.price),'Price required');cents(d.price)}
 s.records[k]={...s.records[k],[d.key]:d}
}
export function operate(s,e){
 const {kind:k,data:d}=e
 const next={...s,records:{...s.records},entries:[...s.entries]}
 if(k==='CSV import'){
  check(Object.hasOwn(catalog,d.table)&&Array.isArray(d.rows)&&d.rows.length>0&&d.rows.length<=500,'Import 1–500 rows')
  d.rows.forEach((r,i)=>{
   try{
    const old=next.records[d.table]?.[r.key]
    if(old)check(d.mode==='Merge'&&d.previous?.[r.key]===JSON.stringify(catalog[d.table].map(f=>old[f])),'Existing or changed row')
    saveRecord(next,d.table,r)
   }
   catch(err){throw Error('Row '+(i+2)+' · '+err.message)}
  })
 }else if(Object.hasOwn(catalog,k))saveRecord(next,k,d)
 else transact(next,e)
 Object.assign(s,next)
}
export function encodeCSV(s,k){
 const keys=catalog[k]
 const escape=x=>'"'+String(x??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
 return '\ufeff'+[keys.join(','),...rows(s,k).map(r=>keys.map(f=>escape(['supplier','channel'].includes(f)&&r[f]?lookup(s,f==='supplier'?'Supplier':'Sales channel',r[f]).name:r[f])).join(','))].join('\r\n')+'\r\n'
}
export function parseCSV(s,k,input,mode='Add'){
 const table=[],keys=catalog[k]
 let row=[],value='',quoted=false
 const src=input.replace(/^\ufeff/,'')+'\n'
 const separator=src.split('\n')[0].includes(';')?';':src.split('\n')[0].includes('\t')?'\t':','
 for(let i=0;i<src.length;i++){
  const c=src[i]
  if(c==='"'){
   if(quoted&&src[i+1]==='"'){value+='"';i++}else quoted=!quoted
  }else if(!quoted&&(c===separator||c==='\n')){
   row.push(value.trim());value=''
   if(c==='\n'){if(row.some(Boolean))table.push(row);row=[]}
  }else value+=c
 }
 const header=table.shift()?.map(x=>x.toLowerCase().replaceAll(' ','_'))
 check(!quoted&&header?.length===keys.length&&keys.every(k=>header.includes(k)),'Use all template columns once')
 const previous={},seen=new Set()
 const data={table:k,mode,previous,name:k+' · '+table.length+' rows',rows:table.map((values,i)=>{
  check(values.length===keys.length,'Wrong column count at row '+(i+2))
  const r={key:crypto.randomUUID()}
  keys.forEach((f,j)=>{
   r[f]=values[header.indexOf(f)].replace(/^'(?=[=+@\-])/,'')
   if(['supplier','channel'].includes(f)&&r[f]){
    const matches=rows(s,f==='supplier'?'Supplier':'Sales channel').filter(x=>x.name===r[f])
    check(matches.length===1,'Row '+(i+2)+' · unknown or ambiguous '+f);r[f]=matches[0].key
   }
  })
  if(mode==='Merge'){
   const old=rows(s,k).find(x=>k==='Supplier'?x.name.toLowerCase()===r.name.toLowerCase():x.sku===r.sku&&(k!=='Price'||x.channel===r.channel))
   if(old){
    check(!seen.has(old.key),'Duplicate record at row '+(i+2))
    seen.add(old.key);r.key=old.key
    previous[r.key]=JSON.stringify(keys.map(f=>old[f]))
   }
  }
  return r
 })}
 operate({...s},{kind:'CSV import',data})
 return data
}

export const groups={Inventory:['Stock receipt','Transfer stock','Physical count']}
const stockFields=['sku','channel','quantity','measure']
Object.assign(forms,{
 'Stock receipt':[...stockFields,'amount','inventory','offset'],
 'Transfer stock':[...stockFields,'destination'],
 'Physical count':['sku','channel','quantity','offset']
})
const slot=(sku,channel)=>JSON.stringify([sku,channel])
export const stock=(s,sku,channel)=>s.stock?.[slot(sku,channel)]||{sku,channel,quantity:0,value:0}
const decimal=n=>(n/100).toFixed(2)
function transact(s,e){
 const {kind:k,data:d}=e
 check(valid(d.name)&&/^\d{4}-\d\d-\d\d$/.test(d.date)&&new Date(d.date).toISOString().slice(0,10)===d.date,'Date and reference required')
 check(!s.operations?.some(o=>o.kind===k&&o.data.name===d.name),'Reference already used for this activity')
 for(const f of forms[k])check(valid(d[f]),'Missing '+f)
 const amount=cents(d.amount)
 if(forms[k].includes('amount'))check(amount>0,'Enter a positive amount')
 const lines=[],movements=[]
 function fund(id){lookup(s,'Financial account',id);const a=s.funds?.[id];check(a,'Link the financial account first');return a}
 function post(dr,cr,n){
  if(!n)return
  check(Number.isSafeInteger(n)&&n>0&&dr!==cr,'Check accounts and amount')
  lines.push({account:dr,debit:decimal(n)},{account:cr,credit:decimal(n)})
 }
 function adjust(sku,channel,qty,value,account){
  lookup(s,'Sales channel',channel)
  const p=product(s,sku),old=stock(s,sku,channel)
  check(p&&Number.isSafeInteger(qty)&&old.quantity+qty>=0,'Insufficient stock for '+sku)
  check(!old.last||old.last<=d.date,'Stock dates must follow movement order')
  const inventory=account||old.inventory
  check(lookup(s,'Account',inventory).type==='Asset'&&(!old.inventory||inventory===old.inventory),'Use the same inventory asset account')
  if(qty<0)value=qty===-old.quantity?-old.value:-Math.round(old.value*(-qty)/old.quantity)
  const item={sku,channel,inventory,last:d.date,value:old.value+value,quantity:old.quantity+qty}
  check(Number.isSafeInteger(item.quantity)&&Number.isSafeInteger(item.value)&&item.value>=0)
  s.stock={...s.stock,[slot(sku,channel)]:item}
  movements.push({sku,channel,qty,value})
  return Math.abs(value)
 }
 function units(line){
  const p=product(s,line.sku)
  check(p&&['Base','Pack'].includes(line.measure),'Check SKU or unit')
  return integer(line.quantity)*(line.measure==='Pack'?integer(p.conversion):1)
 }
 if(k==='Stock receipt'){
  adjust(d.sku,d.channel,units(d),amount,d.inventory)
  post(d.inventory,d.offset,amount)
 }else if(k==='Transfer stock'){
  check(d.destination!==d.channel,'Select another allocation')
  const qty=units(d),cost=adjust(d.sku,d.channel,-qty)
  adjust(d.sku,d.destination,qty,cost,stock(s,d.sku,d.channel).inventory)
 }else if(k==='Physical count'){
  const old=stock(s,d.sku,d.channel)
  check(old.quantity===+d.expected&&old.value===+d.valuation,'Stock changed. Recount before submitting.')
  const diff=integer(d.quantity,0)-old.quantity
  if(diff){
   check(old.quantity,'Receive initial stock with a cost first')
   const value=adjust(d.sku,d.channel,diff,Math.round(old.value*diff/old.quantity))
   if(diff<0)post(d.offset,old.inventory,value)
   else post(old.inventory,d.offset,value)
  }
 }else if(k==='Link account'){
  lookup(s,'Financial account',d.financial)
  check(!s.funds?.[d.financial]&&!Object.values(s.funds||{}).includes(d.asset)&&lookup(s,'Account',d.asset).type==='Asset','Link a unique asset to each account')
  s.funds={...s.funds,[d.financial]:d.asset}
 }else if(groups.Treasury.includes(k)){
  const cash=fund(d.financial)
  if(k==='Opening balance'||k==='Contribution'){
   check(lookup(s,'Account',d.equity).type==='Equity','Equity account required')
   if(k==='Opening balance')check(!s.entries.some(j=>j.lines.some(l=>l.account===cash)),'Account already used')
   else check((lookup(s,'Contributor',d.contributor).admin||'')===(d.beneficiary||''),'Check linked contributor')
   post(cash,d.equity,amount)
  }else if(k==='Deposit')post(cash,d.offset,amount)
  else if(k==='Withdrawal'){
   check(d.beneficiary==='none'||Object.hasOwn(s.admins,d.beneficiary))
   post(d.offset,cash,amount)
  }else post(fund(d.toFund),cash,amount)
 }else if(groups.Spending.includes(k)){
  function open(type,account,party){
   s.open={...s.open,[e.id]:{id:e.id,type,party,account,amount,remaining:amount,ref:d.name,due:d.due||''}}
  }
  if(d.expense)check(lookup(s,'Account',d.expense).type==='Expense','Choose an expense')
  if(d.payable)check(lookup(s,'Account',d.payable).type==='Liability','Choose a liability')
  if(k.endsWith('purchase')){
   const vendor=lookup(s,'Supplier',d.supplier)
   adjust(d.sku,d.channel,units(d),amount,d.inventory)
   if(k==='Credit purchase'){
    check(d.due>=d.date,'Check due date')
    post(d.inventory,d.payable,amount);open('bill',d.payable,vendor.name)
   }else post(d.inventory,fund(d.financial),amount)
  }else if(k==='Expense')post(d.expense,fund(d.financial),amount)
  else if(k==='Cash advance'||k==='Reimbursement claim'){
   check(Object.hasOwn(s.admins,d.beneficiary),'Choose a team member')
   if(k==='Cash advance'){
    check(lookup(s,'Account',d.advance).type==='Asset')
    post(d.advance,fund(d.financial),amount);open('advanceId',d.advance,d.beneficiary)
   }else{
    post(d.expense,d.payable,amount);open('claim',d.payable,d.beneficiary)
   }
  }else{
   const type=forms[k][0],item=s.open?.[d[type]]
   check(item?.type===type&&amount<=item.remaining,'Check outstanding amount')
   if(type!=='bill')check(d.beneficiary===item.party,'Check beneficiary')
   if(type==='advanceId')post(k==='Return advance'?fund(d.financial):d.expense,item.account,amount)
   else post(item.account,fund(d.financial),amount)
   s.open={...s.open,[item.id]:{...item,remaining:item.remaining-amount}}
  }
 }else if(groups.Sales.includes(k)||k==='Online order'){
  lookup(s,'Sales channel',d.channel)
  if(k==='Consolidated sale')integer(d.orders)
  check(lookup(s,'Account',d.revenue).type==='Revenue'&&lookup(s,'Account',d.cogs).type==='Cost of sales','Check sales accounts')
  const quoted=quote(s,d)
  check(quoted.amount===d.amount&&quoted.items.every((l,i)=>l.price===d.items[i].price),'Prices changed. Resubmit with updated pricing.')
  const sold=quoted.items.map(l=>{
   const cost=adjust(l.sku,d.channel,-Number(l.quantity))
   const inventory=stock(s,l.sku,d.channel).inventory
   post(d.cogs,inventory,cost)
   return {...l,cost,inventory}
  })
  if(k==='Online order')recordOrder(s,e,sold,amount,post)
  else post(fund(d.financial),d.revenue,amount)
 }else if(groups.Marketplace.includes(k)){
  settle(s,k,d,amount,post,adjust,fund)
 }else if(k==='Weekly cash count'||k==='Bank reconciliation'){
  fund(d.financial)
  check(Array.isArray(d.pending)&&(k==='Bank reconciliation'||!d.pending.length))
  const r=reconcile(s,d)
  check(cents(d.actual)===r.actual&&r.valid&&r.book===d.book&&r.variance===d.variance&&r.transit===d.transit,'Ledger changed. Reconcile again.')
  check(cents(d.amount)===Math.abs(r.variance),'Review variance')
  const previous=s.reviews?.[d.financial]
  check(!previous||d.date>=previous.date,'Use the latest reconciliation date')
  s.reviews={...s.reviews,[d.financial]:{...d,id:e.id,remaining:r.variance}}
 }else if(k==='Adjust variance'){
  const review=Object.values(s.reviews||{}).find(r=>r.id===d.review)
  check(review?.remaining&&review.date===d.date&&amount===Math.abs(review.remaining),'Use the count date and current variance')
  check(reconcile(s,review).variance===review.remaining,'Balance changed. Reconcile again.')
  const asset=fund(review.financial)
  if(review.remaining>0)post(asset,d.offset,amount)
  else post(d.offset,asset,amount)
  s.reviews={...s.reviews,[review.financial]:{...review,remaining:0}}
 }else if(k==='Close period'){
  const p=bounds(d.frequency,d.date),checks=closeChecks(s,p)
  check(!Object.values(s.closed||{}).some(x=>x.from===p.from&&x.to===p.to),'Already closed')
  check(!checks.waiting&&!checks.unresolved,'Resolve pending activity and variances first')
  check(checks.entries===d.entries&&checks.last===d.last,'Period changed. Review again.')
  s.closed={...s.closed,[e.id]:{...p,frequency:d.frequency,id:e.id,name:d.name}}
 }else if(k==='Reopen period'){
  check(Object.hasOwn(s.closed||{},d.periodId),'Select a locked period')
  s.closed={...s.closed};delete s.closed[d.periodId]
 }else if(k==='Profit allocation'){
  const p=s.closed?.[d.periodId]
  check(p&&d.date>p.to,'Post after the closed period')
  const plan=simulate(s,p,d.reserve)
  check(plan.pool>0&&d.snapshot===JSON.stringify(plan),'Review current shares and available profit')
  for(const other of Object.values(s.plans||{})){
   if(other.to<p.from||p.to<other.from)continue
   check(JSON.stringify(other)===d.snapshot,'Overlapping or changed allocation plan')
  }
  const part=plan.shares.find(x=>x.id===d.contributor)
  check(part&&part.amount===amount&&amount>0&&part.admin===d.beneficiary,'Check participant and share')
  check(!Object.values(s.allocations||{}).some(a=>a.contributor===d.contributor&&a.from===p.from),'Already allocated')
  check(lookup(s,'Account',d.equity).type==='Equity'&&lookup(s,'Account',d.payable).type==='Liability','Check equity and payable accounts')
  post(d.equity,d.payable,amount)
  s.plans={...s.plans,[p.from]:plan}
  s.allocations={...s.allocations,[e.id]:{...d,id:e.id,from:p.from,remaining:amount}}
 }else if(k==='Distribution payment'||k==='Reinvest'){
  const a=s.allocations?.[d.allocation]
  check(a?.remaining>=amount&&a.date<=d.date&&d.contributor===a.contributor&&d.beneficiary===a.beneficiary,'Check date, beneficiary and remaining share')
  if(k==='Reinvest'){
   check(lookup(s,'Account',d.equity).type==='Equity')
   post(a.payable,d.equity,amount)
  }else{
   const asset=fund(d.financial),f=financials(s,'',d.date)
   check(f.funds.find(x=>x.key===asset)?.end>=amount&&f.cash>=amount,'Insufficient available funds')
   post(a.payable,asset,amount)
  }
  s.allocations={...s.allocations,[a.id]:{...a,remaining:a.remaining-amount}}
 }else if(groups.Planning.includes(k)){
  if(k==='Expense budget')check(lookup(s,'Account',d.expense).type==='Expense')
  if(k==='Minimum gross margin')check(amount<=10000,'Enter a percentage up to 100')
  const target={...d,metric:k}
  s.targets={...s.targets,[planKey(target)]:target}
 }else if(k==='Recurring transaction'){
  check(['Expense','Deposit'].includes(d.activity)&&['Weekly','Monthly','Quarterly','Annual'].includes(d.cadence))
  const offset=lookup(s,'Account',d.offset)
  check(d.name.length<=125&&fund(d.financial)!==d.offset&&(d.activity!=='Expense'||offset.type==='Expense'),'Check reference length and offset type')
  s.schedules={...s.schedules,[e.id]:d}
 }else if(k==='Stop recurrence'){
  check(Object.hasOwn(s.schedules||{},d.schedule)&&!s.schedules[d.schedule].cancelled)
  s.schedules={...s.schedules,[d.schedule]:{...s.schedules[d.schedule],cancelled:true}}
 }else throw Error('Unknown operation')
 if(lines.length){
  const j={date:d.date,name:d.name,lines,id:e.id,number:'JE-'+d.date.slice(0,4)+'-'+String(e.seq).padStart(6,'0')}
  j.amount=decimal(totals(s,j));s.entries.push(j)
 }
 s.operations=[...(s.operations||[]),{id:e.id,kind:k,data:d,movements,seq:e.seq}]
}

groups.Treasury=['Link account','Opening balance','Contribution','Deposit','Withdrawal','Fund transfer']
Object.assign(forms,{
 'Link account':['financial','asset'],
 'Opening balance':['financial','amount','equity'],
 Contribution:['contributor','financial','amount','equity'],
 Deposit:['financial','amount','offset'],
 Withdrawal:['financial','amount','offset','beneficiary'],
 'Fund transfer':['financial','toFund','amount']
})
export function balance(s,id){
 return s.entries.reduce((n,j)=>j.lines.reduce((m,l)=>l.account===id?m+cents(l.debit)-cents(l.credit):m,n),0)
}

groups.Spending=['Cash purchase','Credit purchase','Installment','Expense','Reimbursement claim','Reimburse','Cash advance','Liquidate advance','Return advance']
const purchase=['supplier',...stockFields,'amount','inventory']
Object.assign(forms,{
 'Cash purchase':[...purchase,'financial'],
 'Credit purchase':[...purchase,'payable','due'],
 Installment:['bill','financial','amount'],
 Expense:['expense','financial','amount'],
 'Reimbursement claim':['beneficiary','expense','payable','amount'],
 Reimburse:['claim','financial','amount'],
 'Cash advance':['beneficiary','advance','financial','amount'],
 'Liquidate advance':['advanceId','expense','amount'],
 'Return advance':['advanceId','financial','amount']
})

groups.Sales=['Individual sale','Consolidated sale']
const saleFields=['channel','financial','revenue','cogs']
forms['Individual sale']=saleFields
forms['Consolidated sale']=[...saleFields,'orders']
export function quote(s,d){
 check(Array.isArray(d.items)&&d.items.length&&d.items.length<=500,'Add 1–500 product lines')
 let total=0
 const items=d.items.map(l=>{
  const p=product(s,l.sku)
  check(p,'Choose a product')
  const qty=integer(l.quantity),unit=cents(price(s,l.sku,d.channel))
  check(unit>0,'Set a positive price first')
  total+=unit*qty
  return {sku:l.sku,quantity:String(qty),price:decimal(unit)}
 })
 check(Number.isSafeInteger(total),'Sale amount too large')
 return {items,amount:decimal(total)}
}

groups.Marketplace=['Online order','Withholding','Refund','Payout','Settlement deduction','Repay platform']
Object.assign(forms,{
 'Online order':['channel','receivable','revenue','cogs','orders'],
 Withholding:['order','tax','amount'],
 Refund:['order','sku','quantity','restock','amount'],
 Payout:['order','financial','amount'],
 'Settlement deduction':['order','expense','amount'],
 'Repay platform':['order','financial','amount']
})
function recordOrder(s,e,sold,gross,post){
 const {name,date,channel,receivable,revenue,cogs,orders}=e.data
 integer(orders)
 check(lookup(s,'Account',receivable).type==='Asset','Choose a marketplace receivable')
 post(receivable,revenue,gross)
 s.orders={...s.orders,[e.id]:{id:e.id,name,date,channel,receivable,revenue,cogs,sold,gross,orders,withheld:0,refunds:0,fees:0,paid:0}}
}
export const outstanding=o=>o.gross-o.withheld-o.refunds-o.fees-o.paid
function settle(s,k,d,amount,post,adjust,fund){
 const original=s.orders?.[d.order]
 check(original?.id&&original.date<=d.date,'Choose an approved order or batch and check the date')
 const o={...original},ar=o.receivable
 if(k==='Withholding'){
  check(lookup(s,'Account',d.tax).type==='Asset'&&amount+o.withheld<=o.gross,'Check withholding amount and tax asset')
  post(d.tax,ar,amount);o.withheld+=amount
 }else if(k==='Settlement deduction'){
  check(lookup(s,'Account',d.expense).type==='Expense'&&amount+o.fees<=o.gross,'Check deduction')
  post(d.expense,ar,amount);o.fees+=amount
 }else if(k==='Payout'){
  check(outstanding(o)>0&&amount<=outstanding(o),'Payout exceeds outstanding proceeds')
  post(fund(d.financial),ar,amount);o.paid+=amount
 }else if(k==='Repay platform'){
  check(amount<=-outstanding(o),'Repayment exceeds platform credit')
  post(ar,fund(d.financial),amount);o.paid-=amount
 }else if(k==='Refund'){
  let left=integer(d.quantity),limit=0
  check(['Yes','No'].includes(d.restock))
  o.sold=o.sold.map(l=>{
   if(l.sku!==d.sku||!left||!+l.quantity)return l
   const n=Math.min(+l.quantity,left),cost=Math.round(l.cost*n/+l.quantity)
   left-=n;limit+=n*cents(l.price)
   if(d.restock==='Yes'){
    adjust(l.sku,o.channel,n,cost,l.inventory)
    post(l.inventory,o.cogs,cost)
   }
   return {...l,quantity:String(+l.quantity-n),cost:l.cost-cost}
  })
  check(!left&&amount<=limit,'Check refundable units and value')
  post(o.revenue,ar,amount);o.refunds+=amount
 }
 s.orders={...s.orders,[d.order]:o}
}

groups.Reconciliation=['Weekly cash count','Bank reconciliation','Physical count','Adjust variance']
forms['Weekly cash count']=['financial','actual']
forms['Bank reconciliation']=['financial','actual']
forms['Adjust variance']=['review','offset']

groups.Closing=['Close period','Reopen period']
forms['Close period']=['frequency','reason']
forms['Reopen period']=['periodId','reason']

groups.Distributions=['Profit allocation','Distribution payment','Reinvest']
forms['Profit allocation']=['periodId','reserve','contributor','equity','payable']
forms['Distribution payment']=['allocation','financial','amount']
forms.Reinvest=['allocation','equity','amount']

groups.Planning=['Expense budget','Sales target','Minimum gross margin','Cash reserve']
for(const k of groups.Planning)forms[k]=['frequency',...(k==='Expense budget'?['expense']:[]),'amount']

groups.Automation=['Recurring transaction','Stop recurrence']
forms['Recurring transaction']=['activity','cadence','financial','offset','amount']
forms['Stop recurrence']=['schedule']
