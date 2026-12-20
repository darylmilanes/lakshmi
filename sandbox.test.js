import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleHistory,readSandbox,sampleKey,originalKey} from './sandbox.js'
import {replay,apply} from './engine.js'
import {verifyBooks} from './validation.js'
import {reports,report} from './finance.js'

test('sandbox provides balanced books, reports, and an eligible approval',()=>{
 const s=replay(sampleHistory(new Date(2027,0,1,0,5)))
 const f=verifyBooks(s)
 assert.equal(Object.keys(s.admins).length,4)
 assert.equal(s.entries.length,40)
 assert.equal(f.profit,322500)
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
 const first=readSandbox(api)
 assert.equal(storage.get(originalKey),legacy)
 assert.equal(readSandbox(api,originalKey).actor,'owner')
 assert.deepEqual(readSandbox(api).list,first.list)
 storage.set(sampleKey,'broken')
 assert.throws(()=>readSandbox(api))
 assert.equal(storage.get(sampleKey),'broken')
})
