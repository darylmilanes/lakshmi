import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {replay} from './engine.js'
import {financials,report,reports} from './finance.js'
import {validateAppend,verifyBooks} from './validation.js'
import {archive,recover} from './backup.js'
import {quote,stock} from './ops.js'

test('from empty workspace through stock, posted sale, reporting and recovery',async()=>{
 const history=[]
 const event=(kind,data,actor='a')=>{
  const seq=history.length+1
  const e={kind,data,actor,seq,id:'evt'+seq,at:1700000000000+seq}
  validateAppend(history,e)
  history.push(e)
  return e.id
 }
 function approve(kind,data){
  const id=event(kind,data)
  const req=replay(history).requests[id]
  for(const actor of req.eligible)event('Vote',{id,decision:'Approve'},actor)
  assert.equal(replay(history).requests[id].state,'Approved')
 }
 event('Setup',{name:'Trial',person:'Alex',currency:'PHP'})
 event('Administrator',{uid:'b',name:'Bea',status:'Active'})
 for(const uid of ['c','d'])approve('Administrator',{name:uid,uid,status:'Active'})
 const before=history.length
 assert.throws(()=>event('Account',{key:'a',name:'Outside',type:'Asset',code:'10'},'outsider'))
 assert.equal(history.length,before)
 for(const [key,type] of Object.entries({bank:'Asset',goods:'Asset',cap:'Equity',sales:'Revenue',cost:'Cost of sales'}))approve('Account',{key,code:key,type,name:key})
 approve('Financial account',{key:'bank1',name:'Bank'})
 approve('Sales channel',{key:'channel',name:'Retail'})
 const date='2027-01-01',financial='bank1',channel='channel'
 approve('Link account',{date,financial,name:'Link',asset:'bank'})
 approve('Opening balance',{date,name:'Cash',amount:'200',financial,equity:'cap'})
 approve('Product',{key:'item',name:'Pen',sku:'P',price:'8',conversion:'10',unit:'each',pack:'box',brand:'',variation:'',supplier:'',minimum:'1',barcode:''})
 approve('Stock receipt',{date,name:'Stock',inventory:'goods',offset:'bank',sku:'P',measure:'Pack',quantity:'2',channel,amount:'80'})
 const data={date,name:'S1',financial,channel,revenue:'sales',cogs:'cost',items:[{sku:'P',quantity:5}]}
 const id=event('Individual sale',{...data,...quote(replay(history),data)})
 assert.throws(()=>event('Vote',{id,decision:'Approve'}))
 for(const actor of ['b','c','d'])event('Vote',{id,decision:'Approve'},actor)
 const state=replay(history)
 const f=verifyBooks(state)
 assert.equal(f.profit,2000)
 assert.equal(f.cash,16000)
 assert.equal(f.inventory,6000)
 assert.equal(stock(state,'P',channel).quantity,15)
 assert.equal(f.assets,22000)
 for(const title of reports)assert.ok(report(state,title,'','2027-01-31').length)
 const file=await archive(history,'temporary integration password')
 const copy=await recover(await file.arrayBuffer(),'temporary integration password')
 assert.deepEqual(financials(copy.state),f)
 const corrupted=structuredClone(state);corrupted.entries[0].lines[0].debit='20'
 assert.throws(()=>verifyBooks(corrupted))
 assert.throws(()=>validateAppend(history,{...history.at(-1),seq:1}))
})
test('offline shell and release versions agree',()=>{
 const sw=readFileSync('sw.js','utf8'),app=readFileSync('app.js','utf8')
 const version=app.match(/const version='([\d.]+)'/)[1]
 assert(sw.includes("version='lakshmi-"+version+"'"))
 const files=sw.match(/files=\[([^\]]+)\]/)[1].replaceAll("'","").split(',')
 for(const f of files)assert(existsSync(f),f)
 for(const f of files.filter(x=>x.endsWith('.js')))for(const [,path] of readFileSync(f,'utf8').matchAll(/from '\.\/([^']+)'/g))assert(files.includes(path),path)
 for(const icon of JSON.parse(readFileSync('manifest.webmanifest')).icons)assert(files.includes(icon.src))
})
