import {sampleAccounts} from './chart.js'
import {bounds,closeChecks,simulate} from './finance.js'
// Generated only on the device. Never submit these events to the shared books.
import {apply,replay,check} from './engine.js'
import {quote,balance,stock} from './ops.js'
import {dayKey} from './controls.js'

export const previousKey='lakshmi.sandbox.sample.v1'
export const sampleKey='lakshmi.sandbox.sample.v2'
export const originalKey='lakshmi.practice'

export function sampleHistory(now=new Date()){
 const day=ago=>dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-ago,12))
 const history=[],s=replay([])
 let date=day(79)
 function emit(kind,data,actor='demo'){
  const seq=history.length+1,id='sample-'+seq
  const at=Math.min(now.getTime(),new Date(date+'T08:00').getTime()+seq*1000)
  const e={id,seq,at,actor,kind,data}
  apply(s,e);history.push(e)
  return id
 }
 function approve(kind,data){
  const id=emit(kind,data)
  for(const voter of s.requests[id]?.eligible||[])emit('Vote',{id,decision:'Approve'},voter)
  return id
 }
 const people={demo:'Alex Reyes',sam:'Sam Cruz',jo:'Jo Flores',kai:'Kai Lim'}
 emit('Setup',{name:'Paper Grove Supplies',person:people.demo,currency:'PHP'})
 for(const [uid,name] of Object.entries(people).slice(1))approve('Administrator',{uid,name,status:'Active'})
 approve('Business',{key:'profile',name:'Paper Grove Supplies',structure:'Sample partnership',industry:'School and office supplies',start:date})
 for(const [admin,name] of Object.entries({demo:'Financial reporting',sam:'Purchasing',jo:'Stock control',kai:'Marketplace settlements'}))
  approve('Responsibility',{key:'task-'+admin,name,admin})
 for(const [key,name,value,frequency] of [['counts','Cash count','Count every Friday','Weekly'],['close','Month-end close','Match deposits and stock movements','Monthly'],['reviews','Policy review','Review expense limits and stock levels','Quarterly']])
  approve('Settings',{key,name,value,frequency})
 for(const account of sampleAccounts)approve('Account',account)
 const post=(kind,name,fields)=>approve(kind,{name,date,...fields})
 for(const [asset,name,type] of [['cash','Cash drawer','Cash'],['bank','Operating account','Bank'],['gl1015','Petty cash float','Cash'],['gl1030','Merchant wallet','Wallet']]){
  const financial=asset+'-fund'
  approve('Financial account',{key:financial,name,type,reference:'DEMO-'+asset})
  post('Link account','Link '+name,{asset,financial})
 }
 for(const [admin,name] of Object.entries(people)){
  const contributor='member-'+admin
  approve('Contributor',{key:contributor,name,admin,capital:'25000',ownership:'25',profit:'25',loss:'25'})
  post('Contribution','Funding · '+name,{contributor,beneficiary:admin,financial:'bank-fund',amount:'25000',equity:'capital'})
 }
 for(const [key,name,method] of [['store','Shop counter','Individual'],['online','Online market','Daily consolidated']])
  approve('Sales channel',{key,name,method,stock:'Separate'})
 const supplier='source'
 for(const [key,name,notes] of [['source','Meadow Wholesale','Stationery • cash terms'],['paper','Paperline Traders','Paper • 30 days'],['ink','Inkwell Depot','Writing tools • collection'],['desk','Desk Supply Co.','Accessories • delivery']])
  approve('Supplier',{key,name,notes,contact:key+'@example.com'})
 const products=[
  ['P01','Gel pen','Blue',8,18],['P02','Gel pen','Black',8,18],
  ['N01','Spiral notebook','A5',30,65],['F01','Document folder','Green',10,25],
  ['M01','Highlighter','Yellow',14,32],['E01','Eraser','Small',5,12]]
 for(const [sku,name,variation,cost,price] of products){
  approve('Product',{key:sku,sku,name,variation,price:String(price),brand:'Grove',barcode:'DEMO-'+sku,unit:'pc',pack:'box',conversion:'10',minimum:'8',supplier})
  approve('Price',{key:'web-'+sku,sku,channel:'online',price:String(price+3)})
  post('Cash purchase','Buy '+sku,{sku,supplier,inventory:'inventory',channel:'store',quantity:'10',measure:'Pack',amount:String(cost*100),financial:'bank-fund'})
  post('Transfer stock','Allocate '+sku,{sku,channel:'store',destination:'online',quantity:'4',measure:'Pack'})
 }
 const extra=[],prices=[]
 const styles=['Black','Blue','Green','Orange','Purple','Red','Pink','Yellow']
 const ranges=[
  ['A','Binder clip set',15],['B','Ballpoint pen',6],['C','Cardstock pack',24],
  ['D','Document envelope',12],['G','Gel ink refill',7],['H','Highlighter pen',14],
  ['J','Pocket journal',36],['K','Correction tape',18],['L','Label roll',22],
  ['R','Ring binder',45],['S','Sticky notes',16],['T','Tab divider set',21]]
 for(const [index,[prefix,name,cost]] of ranges.entries()){
  for(const [i,variation] of styles.entries()){
   const sku=prefix+String(i+1).padStart(2,'0'),price=cost*2
   extra.push({key:sku,sku,name,variation,brand:['Leaf','Inkwell','Paperline'][index%3],
    barcode:'DEMO-'+sku,unit:'pc',pack:'box',conversion:'10',minimum:'3',
    supplier:['paper','ink','desk'][index%3],price:String(price)})
   prices.push({key:'web-'+sku,sku,channel:'online',price:String(price+5)})
  }
 }
 for(const [table,rows] of [['Product',extra],['Price',prices]])approve('CSV import',{name:table+' catalog',table,rows})
 for(const p of extra){
  post('Cash purchase','Stock '+p.sku,{sku:p.sku,supplier:p.supplier,inventory:'inventory',channel:'store',quantity:'2',measure:'Pack',amount:String(+p.price*10),financial:'bank-fund'})
  post('Transfer stock','Online '+p.sku,{sku:p.sku,channel:'store',destination:'online',quantity:'8',measure:'Base'})
 }
 for(const [i,ago] of [68,54,40,32,25,18,10,6,3,1,0].entries()){
  date=day(ago)
  function sale(kind,channel,items,extra){
   const values=quote(s,{channel,items:items.map(([sku,n])=>({sku,quantity:String(n)}))})
   const order=post(kind,channel+' '+(i+1),{channel,...extra,...values,revenue:channel==='store'?'income':'gl4020',cogs:channel==='store'?'cost':'gl5020'})
   return {order,total:Number(values.amount)}
  }
  sale('Individual sale','store',[['P01',5],['N01',4],['F01',3],[extra[i*8].sku,5],[extra[i*8+1].sku,4]],{financial:'cash-fund'})
  const {order,total}=sale('Online order','online',[['P02',3],['N01',3],['M01',2],[extra[i*8+2].sku,4]],{orders:'3',receivable:'ar'})
  post('Withholding','Tax '+i,{order,tax:'tax',amount:'5'})
  post('Settlement deduction','Fee '+i,{order,expense:'fees',amount:'30'})
  if(i===3)post('Refund','Returned pen',{order,sku:'P02',quantity:'1',restock:'Yes',amount:'21'})
  if(i<10)post('Payout','Payout '+i,{order,financial:'bank-fund',amount:String(i===9?100:total-35-(i===3?21:0))})
  post('Expense','Delivery '+i,{expense:'delivery',financial:'cash-fund',amount:'75'})
 }
 date=day(0)
 post('Credit purchase','Wholesale invoice',{sku:'E01',supplier,inventory:'inventory',channel:'store',quantity:'3',measure:'Pack',amount:'150',payable:'ap',due:day(-7)})
 post('Sales target','Monthly goal',{frequency:'Monthly',amount:'5000'})
 post('Expense budget','Delivery limit',{frequency:'Monthly',expense:'delivery',amount:'1000'})
 const bank='bank-fund',cash='cash-fund'
 post('Fund transfer','Cash float',{financial:bank,toFund:'gl1015-fund',amount:'1500'})
 post('Fund transfer','Wallet float',{financial:bank,toFund:'gl1030-fund',amount:'1000'})
 const bill=post('Credit purchase','Paper restock',{supplier:'paper',sku:'N01',channel:'store',measure:'Pack',quantity:'5',amount:'1500',inventory:'inventory',payable:'ap',due:day(-10)})
 post('Installment','Paper restock part payment',{bill,financial:bank,amount:'600'})
 const claim=post('Reimbursement claim','Team meeting',{expense:'gl6110',payable:'gl2030',amount:'480',beneficiary:'sam'})
 post('Reimburse','Meeting reimbursement',{claim,beneficiary:'sam',financial:bank,amount:'300'})
 const advanceId=post('Cash advance','Courier float',{beneficiary:'jo',advance:'gl1230',financial:bank,amount:'500'})
 post('Liquidate advance','Courier receipts',{advanceId,beneficiary:'jo',expense:'delivery',amount:'350'})
 post('Return advance','Unused float',{advanceId,beneficiary:'jo',financial:cash,amount:'150'})
 for(const [name,expense,amount] of [['Packing tape','gl6040','125'],['Shelf signs','print','95'],['Wallet charges','gl6120','25'],['Online promotion','gl6080','250']])
  post('Expense',name,{financial:'gl1030-fund',expense,amount})
 const item=stock(s,'P01','store')
 post('Physical count','Count adjustment',{sku:item.sku,channel:item.channel,quantity:String(item.quantity-2),expected:String(item.quantity),valuation:String(item.value),offset:'gl5030'})
 post('Cash reserve','Operating buffer',{frequency:'Annual',amount:'15000'})
 post('Minimum gross margin','Margin goal',{frequency:'Quarterly',amount:'35'})
 post('Recurring transaction','Internet plan',{financial:bank,activity:'Expense',offset:'gl6070',cadence:'Monthly',amount:'699'})
 approve('Policy',{target:'Expense',threshold:'0',count:'0'})
 const previous=day(now.getDate()),p=bounds('Monthly',previous)
 const periodId=approve('Close period',{date:previous,name:'Monthly review',frequency:'Monthly',reason:'Sales, stock and expenses checked',...closeChecks(s,p)})
 const plan=simulate(s,p,'30')
 for(const part of plan.shares){
  const amount=(part.amount/100).toFixed(2)
  const common={contributor:part.id,beneficiary:part.admin,amount}
  const allocation=post('Profit allocation','Share · '+part.name,{...common,periodId,reserve:'30',snapshot:JSON.stringify(plan),equity:'gl3050',payable:'gl2060'})
  if(part.admin==='jo')post('Reinvest','Additional investment',{...common,allocation,equity:'gl3020'})
  else if(part.admin!=='kai')post('Distribution payment','Paid · '+part.name,{...common,allocation,financial:bank})
 }
 for(const [financial,kind,asset] of [[cash,'Weekly cash count','cash'],[bank,'Bank reconciliation','bank']]){
  const book=balance(s,asset)
  post(kind,kind+' review',{financial,actual:(book/100).toFixed(2),amount:'0',book,variance:0,transit:0,pending:[]})
 }
 const rejected=emit('Expense',{date,name:'Duplicate delivery receipt',financial:cash,expense:'delivery',amount:'75'},'kai')
 emit('Vote',{id:rejected,decision:'Reject',reason:'Already included in the courier receipts.'})
 emit('Expense',{date,name:'Print shelf labels',financial:'cash-fund',expense:'print',amount:'120'},'sam')
 return history
}

export function readSandbox(storage,key=sampleKey){
 check(key===sampleKey||key===originalKey||key===previousKey,'Unknown sandbox')
 const raw=storage.getItem(key)
 let list=raw?JSON.parse(raw):[]
 check(Array.isArray(list),'Invalid saved sandbox. Original data preserved.')
 if(!list.length&&key===sampleKey){
  list=sampleHistory()
  storage.setItem(key,JSON.stringify(list))
 }
 const state=replay(list)
 check(state.name&&Object.keys(state.admins).length,'No readable saved workspace. Original data preserved.')
 return {list,actor:Object.hasOwn(state.admins,'demo')?'demo':Object.keys(state.admins)[0]}
}
