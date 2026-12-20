import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,replay} from './engine.js'
const events=[]
function add(actor,kind,data){
 const n=events.length+1,e={actor,kind,data,id:String(n),seq:n,at:Date.now()}
 apply(replay(events),e);events.push(e);return e.id
}
const vote=(actor,id,decision='Approve')=>add(actor,'Vote',{id,decision,reason:'review'})
add('a','Setup',{name:'Test',person:'Alice',currency:'PHP'})
for(const uid of ['b','c','d']){
 const voters=Object.keys(replay(events).admins).slice(1)
 const id=add('a','Administrator',{uid,name:uid,status:'Active'})
 voters.forEach(v=>vote(v,id))
}
for(const key of ['100','300']){
 const id=add('a','Account',{key,name:key,code:key,type:'Asset'})
 for(const a of ['b','c','d'])vote(a,id)
}
const journal={date:'2027-01-02',name:'Test',amount:'12.34',lines:[{account:'100',debit:'12.34'},{account:'300',credit:'12.34'}]}
test('unbalanced and unauthorized attempts fail',()=>{
 assert.throws(()=>add('a','Journal',{...journal,lines:[journal.lines[0],{account:'300',credit:'1'}]}))
 assert.throws(()=>add('x','Journal',journal))
})
test('no self, duplicate or beneficiary votes, no rejected posting',()=>{
 const id=add('a','Journal',{...journal,beneficiary:'b'})
 for(const a of ['a','b'])assert.throws(()=>vote(a,id))
 vote('c',id);assert.throws(()=>vote('c',id))
 vote('d',id,'Reject')
 assert.equal(replay(events).entries.length,0)
})
test('post once with all independent votes',()=>{
 const id=add('a','Journal',journal)
 vote('c',id);vote('b',id)
 assert.equal(replay(events).entries.length,0)
 vote('d',id);assert.throws(()=>vote('d',id))
 assert.equal(replay(events).entries.length,1)
})
test('temporary absence needs two independent votes',()=>{
 const id=add('a','Exception',{absent:'d',reason:'Test',until:'2099-01-01'})
 vote('b',id);vote('c',id)
 const j=add('a','Journal',journal)
 vote('b',j);vote('c',j)
 assert.equal(replay(events).entries.length,2)
})
test('policy changes require approval and reject excess allocation',()=>{
 const k=add('a','Policy',{target:'Journal',count:'2',threshold:'10'})
 vote('b',k);vote('c',k)
 assert.equal(replay(events).policies.Journal.count,'2')
 assert.throws(()=>add('a','Contributor',{key:'p',name:'P',capital:'1',profit:'101',loss:'0',ownership:'0'}))
})
test('an expired absence restores the missing vote',()=>{
 const s=replay(events)
 s.exceptions.d.until='2000-01-01'
 delete s.policies.Journal
 apply(s,{kind:'Journal',id:'pending',seq:99,data:journal,actor:'a',at:Date.now()})
 assert.equal(s.requests.pending.required,3)
})
