import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleHistory,readSandbox,sampleKey,previousKey,originalKey} from './sandbox.js'
import {replay,apply} from './engine.js'
import {verifyBooks} from './validation.js'
import {reports,report} from './finance.js'

test('sandbox provides balanced books, reports, and an eligible approval',()=>{
 const s=replay(sampleHistory(new Date(2027,0,1,0,5)))
 const f=verifyBooks(s)
 assert.equal(Object.keys(s.admins).length,4)
 assert.equal(s.entries.length,194)
 assert.equal(f.profit,523600)
 assert(f.cash>0&&f.inventory>0)
 for(const name of reports)assert(report(s,name,'','2027-01-01').length>1)
 const r=Object.values(s.requests).find(r=>r.state==='Pending')
 assert(r.eligible.includes('demo'))
 for(const actor of r.eligible)apply(s,{actor,kind:'Vote',id:'approval-'+actor,data:{id:r.id,decision:'Approve'},seq:s.audit.length+1,at:Date.now()})
 assert.equal(verifyBooks(s).profit,f.profit-12000)
})
test('saved books and sample books remain isolated across reopens',()=>{
 const storage=new Map()
 const api={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
 const legacy=JSON.stringify([{id:'existing',seq:1,actor:'owner',kind:'Setup',data:{person:'A',name:'Existing',currency:'PHP'},at:1}])
 storage.set(originalKey,legacy)
 storage.set(previousKey,legacy)
 const first=readSandbox(api)
 assert.equal(storage.get(originalKey),legacy)
 assert.equal(storage.get(previousKey),legacy)
 assert.equal(readSandbox(api,previousKey).actor,"owner")
 assert.equal(readSandbox(api,originalKey).actor,'owner')
 assert.deepEqual(readSandbox(api).list,first.list)
 storage.set(sampleKey,'broken')
 assert.throws(()=>readSandbox(api))
 assert.equal(storage.get(sampleKey),'broken')
})

test('sample chart and catalog survive storage and month boundaries',()=>{
 for(const now of [new Date(2028,1,29),new Date(2027,2,31),new Date(2026,11,20)]){
  const s=replay(JSON.parse(JSON.stringify(sampleHistory(now))))
  verifyBooks(s)
  const accounts=Object.values(s.records.Account)
  assert.equal(new Set(accounts.map(a=>a.code)).size,64)
  assert.equal(Object.keys(s.records.Product).length,102)
  const used=new Set(s.entries.flatMap(j=>j.lines.map(l=>s.records.Account[l.account].type)))
  assert.equal(used.size,6)
 }
})
