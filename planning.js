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

// Break-even assumes operating expenses are fixed and product costs are variable.
export function insights(s,from,to){
 const f=financials(s,from,to)
 const products=new Map(),channels=new Map(),orders=new Map()
 let investment=0
 function item(map,key){
  if(!map.has(key))map.set(key,{sales:0,cost:0,fees:0,units:0})
  return map.get(key)
 }
 for(const o of s.operations||[]){
  const d=o.data
  if(d.date>to)continue
  if(o.kind==='Contribution'||o.kind==='Reinvest')investment+=Math.round(+d.amount*100)
  if(o.kind==='Online order')orders.set(o.id,d.channel)
  if(d.date<from)continue
  if(['Individual sale','Consolidated sale','Online order'].includes(o.kind)){
   d.items.forEach((line,i)=>{
    for(const r of [item(products,line.sku),item(channels,d.channel)]){
     r.units+=+line.quantity
     r.sales+=Math.round(+line.price*100)*+line.quantity
     r.cost-=o.movements[i].value
    }
   })
  }else if(o.kind==='Refund'){
   for(const r of [item(products,d.sku),item(channels,orders.get(d.order))]){
    r.units-=+d.quantity;r.sales-=Math.round(+d.amount*100)
    r.cost-=o.movements.reduce((t,m)=>t+m.value,0)
   }
  }else if(o.kind==='Settlement deduction')item(channels,orders.get(d.order)).fees+=Math.round(+d.amount*100)
 }
 return {products,channels,investment,profit:f.profit,
  roi:investment>0?100*f.profit/investment:null,
  breakEven:f.revenue>0&&f.gross>0&&f.expenses>=0?Math.ceil(f.expenses*f.revenue/f.gross):null}
}
