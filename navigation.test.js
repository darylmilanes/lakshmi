import test from 'node:test'
import assert from 'node:assert/strict'
import {navigation} from './navigation.js'

test('each page occurs once and only its own section opens',()=>{
 const all=navigation({page:'Home'}).groups.flatMap(g=>g.items)
 assert.deepEqual([...all].sort(),'Approvals Audit Automation Closing Configuration Data Distributions Drafts Home Insights Inventory Journal Ledger Marketplace Planning Policies Products Reconciliation Reports Sales Spending Team Treasury'.split(' '))
 assert.equal(new Set(all).size,all.length)
 for(const page of all){
  const active=navigation({page}).groups.filter(g=>g.open)
  assert.equal(active.length,1)
  assert(active[0].items.includes(page))
 }
})
test('navigation adapts to workspace and installation',()=>{
 assert.equal(navigation({sandbox:true,sample:true}).switchLabel,'My local books')
 assert.equal(navigation({sandbox:true}).switchLabel,'Sample books')
 assert.equal(navigation({standalone:true}).showInstall,false)
 const recovery=navigation({recovery:true})
 assert.equal(recovery.exit,'Exit recovery')
 assert(!recovery.groups.flatMap(g=>g.items).includes('Drafts'))
 assert.equal(navigation({}).switchLabel,'')
})
test('find pages by task, including across sections',()=>{
 const result=query=>navigation({query}).groups.flatMap(g=>g.items)
 assert.deepEqual(result('refund'),['Marketplace'])
 assert.deepEqual(result('Budget'),['Planning'])
 assert.deepEqual(result('analysis'),['Home','Reports','Planning','Insights'])
 assert.deepEqual(result('zzzzz'),[])
})
