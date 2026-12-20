// Generated only on the device. Never submit these events to the shared books.
import {apply,replay,check} from './engine.js'
import {quote} from './ops.js'
import {dayKey} from './controls.js'

export const sampleKey='lakshmi.sandbox.sample.v1'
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
 const chart=[
  ['cash','1010','Store cash','Asset'],['bank','1020','Business bank','Asset'],
  ['inventory','1100','Merchandise inventory','Asset'],['ar','1200','Marketplace receivable','Asset'],
  ['tax','1250','Withholding tax credits','Asset'],['ap','2010','Supplier payables','Liability'],
  ['capital','3010','Capital','Equity'],['income','4010','Merchandise sales','Revenue'],
  ['cost','5010','Cost of sales','Cost of sales'],['delivery','6010','Delivery','Expense'],
  ['print','6020','Printing','Expense'],['fees','6030','Platform fees','Expense']]
 for(const [key,code,name,type] of chart)approve('Account',{key,code,name,type})
 const post=(kind,name,fields)=>approve(kind,{name,date,...fields})
 for(const [asset,name,type] of [['cash','Cash drawer','Cash'],['bank','Operating account','Bank']]){
  const financial=asset+'-fund'
  approve('Financial account',{key:financial,name,type,reference:''})
  post('Link account','Link '+name,{asset,financial})
 }
 for(const [admin,name] of Object.entries(people)){
  const contributor='member-'+admin
  approve('Contributor',{key:contributor,name,admin,capital:'10000',ownership:'25',profit:'25',loss:'25'})
  post('Contribution','Funding · '+name,{contributor,beneficiary:admin,financial:'bank-fund',amount:'10000',equity:'capital'})
 }
 for(const [key,name,method] of [['store','Shop counter','Individual'],['online','Online market','Daily consolidated']])
  approve('Sales channel',{key,name,method,stock:'Separate'})
 const supplier='source'
 approve('Supplier',{key:supplier,name:'Meadow Wholesale',contact:'',notes:'Fictional supplier'})
 const products=[
  ['P01','Gel pen','Blue',8,18],['P02','Gel pen','Black',8,18],
  ['N01','Spiral notebook','A5',30,65],['F01','Document folder','Green',10,25],
  ['M01','Highlighter','Yellow',14,32],['E01','Eraser','Small',5,12]]
 for(const [sku,name,variation,cost,price] of products){
  approve('Product',{key:sku,sku,name,variation,price:String(price),brand:'Grove',barcode:'',unit:'pc',pack:'box',conversion:'10',minimum:'8',supplier})
  approve('Price',{key:'web-'+sku,sku,channel:'online',price:String(price+3)})
  post('Cash purchase','Buy '+sku,{sku,supplier,inventory:'inventory',channel:'store',quantity:'10',measure:'Pack',amount:String(cost*100),financial:'bank-fund'})
  post('Transfer stock','Allocate '+sku,{sku,channel:'store',destination:'online',quantity:'4',measure:'Pack'})
 }
 for(const [i,ago] of [68,40,18,6,1].entries()){
  date=day(ago)
  function sale(kind,channel,items,extra){
   const values=quote(s,{channel,items:items.map(([sku,n])=>({sku,quantity:String(n)}))})
   const order=post(kind,channel+' '+(i+1),{channel,...extra,...values,revenue:'income',cogs:'cost'})
   return {order,total:Number(values.amount)}
  }
  sale('Individual sale','store',[['P01',8+i],['N01',4+i],['F01',3+i]],{financial:'cash-fund'})
  const {order,total}=sale('Online order','online',[['P02',5+i],['N01',3+i],['M01',2+i]],{orders:'3',receivable:'ar'})
  post('Withholding','Tax '+i,{order,tax:'tax',amount:'5'})
  post('Settlement deduction','Fee '+i,{order,expense:'fees',amount:'30'})
  if(i<4)post('Payout','Payout '+i,{order,financial:'bank-fund',amount:String(total-35)})
  post('Expense','Delivery '+i,{expense:'delivery',financial:'cash-fund',amount:'75'})
 }
 date=day(0)
 post('Credit purchase','Wholesale invoice',{sku:'E01',supplier,inventory:'inventory',channel:'store',quantity:'3',measure:'Pack',amount:'150',payable:'ap',due:day(-7)})
 post('Sales target','Monthly goal',{frequency:'Monthly',amount:'5000'})
 post('Expense budget','Delivery limit',{frequency:'Monthly',expense:'delivery',amount:'1000'})
 emit('Expense',{date,name:'Print shelf labels',financial:'cash-fund',expense:'print',amount:'120'},'sam')
 return history
}

export function readSandbox(storage,key=sampleKey){
 check(key===sampleKey||key===originalKey,'Unknown sandbox')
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
