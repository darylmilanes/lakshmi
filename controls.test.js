import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {monthGrid,dayKey,displayDate,validateForm,refreshPicker} from './controls.js'

test('calendar respects local dates, leap years, year changes and midnight',()=>{
 const feb=monthGrid(2028,1)
 assert.equal(feb.indexOf('2028-02-01'),2)
 assert.equal(feb.at(-1),'2028-02-29')
 assert.equal(monthGrid(2027,12).at(-1),'2028-01-31')
 assert.equal(dayKey(new Date(2026,11,20,0,5)),'2026-12-20')
 assert.equal(displayDate('2026-12-05'),'Dec 5, 2026')
 assert.match(displayDate('2026-12-05T08:30'),/8:30 AM/)
})
test('a missing picker value targets its visible control without invoking native validation',()=>{
 let scrolled=false
 const button={setAttribute(){},scrollIntoView(){scrolled=true}}
 const f={elements:[{willValidate:true,hidden:true,validity:{valueMissing:true},nextElementSibling:button,closest:()=>null,name:'Channel'}]}
 assert.throws(()=>validateForm(f),/Channel is required/)
 assert.ok(scrolled)
})
test('picker reflects assigned date and read-only state',()=>{
 const b={classList:{contains:()=>true},firstElementChild:{},dataset:{label:'Date'},setAttribute(){}}
 refreshPicker({value:'2027-01-04',nextElementSibling:b,readOnly:true})
 assert.equal(b.firstElementChild.textContent,'Jan 4, 2027')
 assert.equal(b.disabled,true)
})
test('menu has a separate layout and app-owned confirmations',()=>{
 const app=readFileSync('app.js','utf8'),css=readFileSync('style.css','utf8')
 const menu=app.slice(app.indexOf('function menu(){'),app.indexOf("window.addEventListener('beforeinstallprompt'"))
 assert.doesNotMatch(menu,/icon\('Close'\)|<hr>/)
 assert.match(menu,/menuBody/)
 assert.doesNotMatch(app,/(?<!\.)\b(?:alert|confirm|prompt|reportValidity)\(/)
 assert.doesNotMatch(css,/:focus/)
 assert.match(css,/dialog.menu\{[^}]*border-radius:0/)
})
