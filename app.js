import {navigation,pageLabel} from './navigation.js'
import {readSandbox,sampleKey,previousKey,originalKey} from './sandbox.js'
import {dayKey,displayDate,bindDropdowns,choose,ask,refreshPicker,validateForm} from './controls.js'
import {authMessage} from './signin.js'
import {archive,recover} from './backup.js'
import {alerts,upcoming} from './planning.js'
import {insights} from './planning.js'
import {measures} from './planning.js'
import {simulate,participant} from './finance.js'
import {bounds,closeChecks} from './finance.js'
import {cashLines,reconcile} from './finance.js'
import {report,reports} from './finance.js'
import {pdf,csv} from './export.js'
import {financials} from './finance.js'
import {outstanding,quote,balance,groups,stock,catalog,forms,kinds,rows,options,product,price,encodeCSV,parseCSV} from './ops.js'
import config,{postingURL} from './config.js'
import {connect} from './cloud.js'
import {apply,extend,replay,check,totals,cents,eligibleNow} from './engine.js'
const version='3.3.6', $=q=>document.querySelector(q), main=$('main'), modal=$('dialog')
let synced=false,sending=false,cloud,stop,uid,events=[],s,page='Home',practice=false,install,timer
const h=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const icons={
 Stock:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
 Eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
 Hidden:'M3 3L21 21M3 12Q5 8 8 7M12 5Q18 5 22 12L19 16M16 18Q8 22 3 12',
 
 Down:'M6 9l6 6 6-6',Back:'M15 5l-7 7 7 7',Bag:'M4 8h16l1 13H3ZM9 9V6a3 3 0 0 1 6 0v3',
 Chart:'M4 19V9m8 10V4m8 15v-6',Calendar:'M3 5h18v16H3ZM7 2v6m10-6v6M3 10h18',
 Exit:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',Install:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 Refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 Menu:'M3 6h18M3 12h18M3 18h18',Home:'M3 11L12 3l9 8v10h-7v-7h-4v7H3Z',Drafts:'M5 3h14v18H5ZM8 8h8M8 13h6',Team:'M12 8a4 4 0 1 0 0 .1M2 21v-3q0-5 6-5t6 5v3M16 5q6 3 0 6M17 14q5 1 5 7',Approvals:'M3 12l6 6L21 5',Ledger:'M12 6Q6 3 2 5v14q6-2 10 1 5-3 10-1V5q-5-2-10 1v14',Close:'M5 5l14 14M19 5L5 19'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>'
let actions=[]
function btn(label,fn,cls='',title=''){
 const id=actions.push(fn)-1
 return '<button type="button" class="'+cls+'" data-i="'+id+'" '+(title?'aria-label="'+title+'"':'')+'>'+label+'</button>'
}
function error(e){const el=(modal.open?modal.querySelector('.error'):$('.error'))||$('output');el.textContent=e.message||e;if(modal.open)el.scrollIntoView?.({block:'nearest'})}
bindDropdowns(document)
document.onclick=async e=>{
 if(modal.open&&modal.classList.contains('menu')&&modal.contains(e.target)&&!e.target.closest('button,summary,input')){
  e.preventDefault();modal.close();return
 }
 if(e.target===modal){
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)await dismiss()
  return
 }
 const eye=e.target.closest('.eye')
 if(eye){
  e.preventDefault()
  const input=eye.previousElementSibling,show=input.type==='password'
  input.type=show?'text':'password'
  eye.innerHTML=icon(show?'Hidden':'Eye')
  eye.setAttribute('aria-label',show?'Hide password':'Show password')
  return
 }
 if(e.target.matches('.productSearch')){choose(e.target);return}
 const trigger=e.target.closest('.pick')
 if(trigger){e.preventDefault();choose(trigger,new Set(s?.entries.map(j=>j.date)));return}
 const b=e.target.closest('[data-i]');if(!b)return
 b.disabled=true;try{await actions[b.dataset.i]()}catch(e){error(e)}finally{b.disabled=false}
}
function toast(t){clearTimeout(timer);$('output').textContent=t;timer=setTimeout(()=>$('output').textContent='',3000)}
function field(k,label,value='',type='text',extra='required'){
 const attr=' name="'+k+'" '+extra
 const array=Array.isArray(type),custom=array||type==='date'||type==='datetime-local'
 let caption='Select'
 const list=array?type.map((item,i)=>{
  const [v,l]=Array.isArray(item)?item:[item,item]
  if(!v&&(k==='sku'||k==='item'))return '<option hidden value=""></option>'
  if(!i||value===v)caption=l
  return '<option value="'+h(v)+'" '+(value===v?'selected':'')+'>'+h(l)+'</option>'
 }).join(''):''
 const control=array?'<select hidden'+attr+'>'+list+'</select>':'<input '+(custom?'hidden ':'')+'type="'+type+'" value="'+h(value)+'"'+attr+'>'
 if(custom&&!array)caption=displayDate(value)
 if(type==='password')return '<label class="field"><span>'+h(label)+'</span><span class="password">'+control+'<button type="button" class="eye iconButton" aria-label="Show password">'+icon('Eye')+'</button></span></label>'
 if(array){
  const product=k==='item'||k==='sku'
  const opener=product?'<input type="search" class="productSearch" autocomplete="off" placeholder="Search by SKU or product" aria-label="'+h(label)+'" aria-expanded="false" value="'+h(value?caption:'')+'">':
   '<button type="button" class="pick" data-label="'+h(label)+'" aria-expanded="false" aria-label="'+h(label+', '+caption)+'"><span>'+h(caption)+'</span>'+icon('Down')+'</button>'
  return '<div class="field choice"><span>'+h(label)+(extra.includes('required')?'':' · optional')+'</span>'+control+opener+'</div>'
 }
 const trigger=custom?'<button type="button" class="pick" data-label="'+h(label)+'" aria-haspopup="dialog" aria-label="'+h(label+', '+caption)+'"><span>'+h(caption)+'</span>'+icon(array?'Down':'Calendar')+'</button>':''
 return '<label class="field"><span>'+h(label)+(extra.includes('required')||extra.includes('readonly')?'':' · optional')+'</span>'+control+trigger+'</label>'
}
let dirty=false,submitting=false
async function dismiss(){
 if(submitting)return
 if(!modal.classList.contains('menu')&&dirty&&!await ask('Discard unsaved changes?','Discard'))return
 modal.close()
}
modal.oncancel=e=>{e.preventDefault();dismiss()}
function dialog(title,body,save,label='Save'){
 dirty=false
 modal.setAttribute?.('aria-label',title)
 modal.className='sheetDialog'
 modal.innerHTML='<div class="topline"><h2 class="grow" tabindex="-1" autofocus>'+h(title)+'</h2>'+btn(icon('Close'),dismiss,'iconButton','Close')+'</div><form novalidate>'+body+'<p class="error" role="alert"></p>'+(save?'<footer class="row">'+btn('Cancel',dismiss)+'<button class="primary">'+label+'</button></footer>':'')+'</form>'
 modal.showModal()
 modal.scrollTop=0
 const form=modal.querySelector('form')
 form.addEventListener?.('input',e=>{
  if(save)dirty=true
  e.target.removeAttribute('aria-invalid')
  e.target.nextElementSibling?.removeAttribute('aria-invalid')
 })
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!save||submitting)return
  const b=e.submitter
  submitting=true
  if(b)b.disabled=true
  try{
   validateForm(form)
   await save(Object.fromEntries(new FormData(form)))
   modal.close();draw()
  }catch(err){error(err)}finally{submitting=false;if(b)b.disabled=false}
 }
}
const row=(title,detail='',action='')=>{
 const tap=action.match(/^<button type="button" class="[^"]*" data-i="(\d+)"[^>]*>(Edit|View|Review|Details|Manage)<\/button>$/)
 if(tap)return '<button class="record" type="button" data-i="'+tap[1]+'"><span class="grow"><strong>'+h(title)+'</strong><small>'+h(detail)+'</small></span>'+icon('Down')+'</button>'
 return '<article class="row"><div class="grow"><strong>'+h(title)+'</strong><small>'+h(detail)+'</small></div>'+action+'</article>'
}
const menus=['Home','Team','Drafts'],tabs=['Home','Team','Drafts']
let dashboardY=0,cashExpanded=false
function resetDashboard(){
 main.innerHTML=''
 dashboardY=0
 cashExpanded=false
 page='Home'
 scrollTo(0,0)
}
function go(p){
 if(page==='Home'){
  dashboardY=window.scrollY||0
  cashExpanded=main.querySelector?.('#dashboardCash')?.open||false
 }
 modal.close()
 page=p
 draw()
 main.focus?.({preventScroll:true})
 scrollTo(0,p==='Home'?dashboardY:0)
}
async function refreshApp(){
 if(!navigator.onLine){modal.close();toast('Connect to refresh');return}
 const loading=document.createElement('dialog')
 loading.className='updating'
 loading.innerHTML='<div role="status"><div class="spinner"><img src="icon-192.png" width="56" alt=""></div>Loading updates…</div>'
 loading.oncancel=e=>e.preventDefault()
 document.body.append(loading);loading.showModal()
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),30000)
 async function update(){
  if(!navigator.serviceWorker){
   const url=new URL(location.href)
   url.searchParams.set('refresh',Date.now())
   return url
  }
  const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  await reg.update()
  const worker=reg.installing||reg.waiting||reg.active
  await new Promise((resolve,reject)=>{
   function changed(){
    if(worker.state==='activated')resolve()
    else if(worker.state==='redundant')reject()
    else return
    worker.removeEventListener('statechange',changed)
   }
   worker.addEventListener('statechange',changed)
   changed()
  })
  await new Promise((resolve,reject)=>{
   const {port1,port2}=new MessageChannel()
   port1.onmessage=e=>{port1.close();e.data===true?resolve():reject()}
   controller.signal.addEventListener('abort',()=>port1.close(),{once:true})
   worker.postMessage('refresh-shell',[port2])
  })
 }
 try{
  const [url]=await Promise.all([
   Promise.race([update(),new Promise((_,reject)=>controller.signal.onabort=()=>reject())]),
   new Promise(resolve=>setTimeout(resolve,700))
  ])
  if(url)location.replace(url)
  else location.reload()
 }catch{
  loading.close();loading.remove();modal.close()
  toast('Unable to refresh. Please try again.')
 }finally{clearTimeout(timer)}
}
function menu(){
 modal.className='menu'
 modal.setAttribute?.('aria-label','Navigation')
 const context={page,recovery,sandbox:practice,sample:localKey===sampleKey,
  standalone:Boolean(window.navigator?.standalone||window.matchMedia?.('(display-mode: standalone)').matches)}
 const model=navigation(context)
 const brand='<div class="brand"><img width="40" height="40" alt="" src="icon-192.png"><div><strong>Lakshmi</strong><small>'+h(recovery?'Read-only copy':practice?'Sandbox':s.name||'Setup')+' · v'+version+'</small></div></div>'
 const waiting=requests().filter(r=>r.state==='Pending'&&!r.votes.includes(uid)&&eligibleNow(s,r,uid)).length
 const badge=waiting&&!recovery?'<small class="count" aria-label="'+waiting+' awaiting your approval">'+waiting+'</small>':''
 const links=new Map(model.groups.flatMap(g=>g.items).map(p=>[p,btn(h(pageLabel(p)),()=>go(p),p===page?'current':'').replace('<button ',p===page?'<button aria-current="page" ':'<button ')]))
 function sections(view){
  return view.groups.map(({name,icon:key,items,open})=>{
   const count=items.includes('Approvals')?badge:''
   return '<details '+(view.searching?'':'name="sections" ')+(open?'open':'')+'><summary>'+icon(key)+'<span>'+name+'</span>'+count+icon('Down')+'</summary>'+items.map(p=>links.get(p)).join('')+'</details>'
  }).join('')||'<p role="status">No matching pages</p>'
 }
 const switcher=model.switchLabel?btn(icon('Bag')+model.switchLabel,()=>openSandbox(sampleKey===localKey?originalKey:sampleKey)):''
 const installAction=model.showInstall?btn(icon('Install')+'Install app',async()=>{
  if(install){await install.prompt();install=null}
  else dialog('Install app','On iPhone, tap Share → Add to Home Screen. On Android, open the browser menu → Install app.')
 }):''
 const earlier=practice&&localKey!==previousKey&&localStorage.getItem(previousKey)?btn(icon('Bag')+'Previous sample books',()=>openSandbox(previousKey)):''
 const tools=switcher+earlier+installAction+btn(icon('Refresh')+'Refresh app',refreshApp)+btn(icon('Exit')+model.exit,async()=>{
  if(await ask(model.exit+'?',model.exit))await logout()
 },'danger')
 modal.innerHTML='<div class="menuBody" tabindex="-1" autofocus>'+brand+
  '<input type="search" id="pageSearch" aria-label="Find a page" placeholder="Find a page" autocomplete="off">'+
  '<div id="sections">'+sections(model)+'</div><div class="tools">'+tools+'</div><p role="alert" class="error"></p></div>'
 const filter=modal.querySelector('#pageSearch')
 filter.oninput=()=>{
  const view=navigation({...context,query:filter.value})
  modal.querySelector('#sections').innerHTML=sections(view)
  modal.querySelector('.tools').hidden=view.searching
 }
 modal.showModal()
 modal.scrollTop=0
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
navigator.serviceWorker?.register('./sw.js',{updateViaCache:'none'})
let localKey=originalKey
function openSandbox(key=sampleKey){
 const empty=key===originalKey&&[null,undefined,'','[]'].includes(localStorage.getItem(key))
 const {list,actor}=empty?{list:[],actor:'demo'}:readSandbox(localStorage,key)
 stop?.();stop=null
 modal.close()
 practice=true;recovery=false;synced=false;localKey=key;uid=actor;resetDashboard()
 period={from:'',to:todayLocal()}
 load(list)
}
async function send(kind,data){
 check(!recovery,'Read-only recovery copy')
 check(s.name||kind==='Setup','Create your workspace before submitting.')
 check(!s.audit.some(e=>e.invalid),'Invalid event history. Review Audit before posting.')
 const event={actor:uid,kind,data,at:Date.now(),seq:events.length+1,id:crypto.randomUUID()}
 check(!sending,'Submission in progress')
 apply(structuredClone(s),event)
 if(practice){
 check((JSON.parse(localStorage.getItem(localKey)||'[]')).length===events.length,'Refresh to see recent changes')
 const next=[...events,event]
 localStorage.setItem(localKey,JSON.stringify(next));extend(s,[event]);events=next;draw()
 }else{
  check(navigator.onLine&&cloud&&synced,'Wait for the shared books to synchronize')
  const n=events.length
  sending=true
  try{await cloud.append({actor:uid,kind,data},n);if(events.length===n)synced=false}
  finally{sending=false}
 }
 toast(kind==='Vote'?'Decision recorded':kind==='Setup'?'Workspace created':'Activity recorded')
}
function load(list){events=list;s=replay(events);draw()}
const googleLogo='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9Z"/><path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z"/></svg>'
function accountDialog(register){
 const email=$('#credentials').elements.email.value
 const fields=field('email','Email',email,'email','required autocomplete="username" autocapitalize="none"')
 const extra=register?
  field('password','Password','','password','required autocomplete="new-password"')+
  field('repeat','Confirm password','','password','required autocomplete="new-password"')+
  '<small>Your administrator must grant access to the shared books.</small>':'<small>Enter your email to receive a password reset link.</small>'
 dialog(register?'Sign up':'Forgot password',fields+extra,async d=>{
  if(register)check(d.password===d.repeat,'Passwords do not match.')
  try{
   if(register)await cloud.signup(d.email,d.password)
   else{await cloud.reset(d.email);toast('Check your inbox for a reset link.')}
  }catch(err){throw Error(authMessage(err,location.hostname))}
 },register?'Create account':'Send link')
}
function login(){
 recovery=false
 synced=false;uid=null;practice=false;events=[];s=null;resetDashboard();modal.close();$('header').innerHTML=$('nav').innerHTML=''
 const form=cloud?'<form id="credentials" novalidate>'+
  field('email','Email','','email','required autocomplete="username" autocapitalize="none"')+
  field('password','Password','','password','required autocomplete="current-password"')+
  btn('Forgot password?',()=>accountDialog(false),'quiet forgot')+
  '<div class="authActions"><button type="submit" class="primary">Sign in with email</button>'+
  btn(googleLogo+'Continue with Google',()=>authenticate('google'),'google')+
  btn('Sign up',()=>accountDialog(true),'active')+'</div></form>':
  '<small role="status">Connecting to Firebase…</small>'
 main.innerHTML='<section class="login"><div class="identity"><img src="icon-512.png" alt="" width="136" height="136"><h1>Lakshmi Books</h1><small>Accounting workspace</small><small class="version">v'+version+'</small></div><p class="error" role="alert"></p>'+form+
  btn('Open Sandbox',()=>openSandbox(),'quiet practice')+'</section>'
 const el=$('#credentials')
 if(cloud&&el)el.onsubmit=e=>{e.preventDefault();authenticate('login')}
}
async function authenticate(method){
 const el=$('#credentials')
 if(!el||el.dataset.busy)return
 const {email,password}=el.elements
 if(method==='login'&&(!email.validity.valid||!password.value)){error('Enter your email and password.');return}
 el.dataset.busy='1'
 const buttons=main.querySelectorAll('button')
 buttons.forEach(b=>b.disabled=true)
 $('.error').textContent=''
 try{
  // Preserve user activation on iOS. Do not await persistence, imports or network checks first.
  if(method==='google')await cloud.google()
  else if(method==='login')await cloud.login(email.value,password.value)
 }catch(err){if(el.isConnected)error(authMessage(err,location.hostname))}
 finally{delete el.dataset.busy;buttons.forEach(b=>b.disabled=false)}
}
async function logout(){stop?.();if(practice){location.reload();return}if(recovery){location.reload();return}if(cloud){localStorage.removeItem('lakshmi.cache.'+config.projectId+'.'+uid);await cloud.logout()};login()}
const dbp=new Promise((resolve,reject)=>{const r=indexedDB.open('lakshmi.notes',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
async function draftStore(value){
 const db=await dbp,key=(practice?(localKey===sampleKey?'sandbox-sample-v2':localKey===previousKey?'sandbox-sample':'local'):config.projectId)+':'+uid
 return new Promise((resolve,reject)=>{const t=db.transaction('drafts',value?'readwrite':'readonly'),store=t.objectStore('drafts'),r=value?store.put(value,key):store.get(key);t.oncomplete=()=>resolve(r.result||[]);t.onabort=()=>reject(t.error)})
}
function note(d={},id=-1){
 check(!recovery,'Read-only recovery copy')
 dialog('Local draft',field('name','Title',d.name)+'<label>Notes<textarea name="body" rows="6">'+h(d.body)+'</textarea></label>',async data=>{let a=await draftStore();a[id<0?a.length:id]=data;await draftStore(a);toast('Saved on device')})
}
async function drafts(){
 if(recovery)return
 const a=await draftStore()
 if(page==='Drafts'&&uid)$('#notes').innerHTML=a.map((d,i)=>row(d.name,d.body,btn('Edit',()=>d.journal?entry(d.journal):note(d,i))+btn('Delete',async()=>{if(await ask('Delete local draft?')){a.splice(i,1);await draftStore(a);draw()}},'danger'))).join('')||'<p>No local drafts yet.</p>'
}
function team(){
 return (practice?'<small>Sandbox · switch users to test approvals.</small>':'')+btn('Add administrator',()=>admin(),'primary')+Object.entries(s.admins).map(([id,n])=>row(n,id===uid?'You · Equal administrator':'Administrator',btn('Manage',()=>admin(id,n))+(practice&&id!==uid?btn('Switch',()=>{uid=id;draw()}):''))).join('')
}
function admin(id='',name=''){
 dialog('Administrator',field('uid',practice?'Sandbox ID':'Firebase user UID',id,'text',id?'readonly':'required')+field('name','Full name',name)+field('status','Access','Active',id?['Active','Remove']:['Active']),d=>send('Administrator',d))
}
function home(){
 const low=Object.values(s.stock||{}).filter(x=>x.quantity<=+product(s,x.sku).minimum).length
 
 return (low?btn(low+' low stock alerts',()=>go('Inventory'),'warn'):'')+automationBadge()+dashboard()+'<div class="grid">'+[...modules,'Journal','Ledger','Approvals','Configuration'].map(p=>'<article>'+btn((icons[p]?icon(p):'')+p,()=>go(p))+'</article>').join('')+'</div>'
}
const views={Home:home,Team:team,Drafts:()=>{drafts();return btn('New draft',()=>note(),'primary')+'<p>On this device only</p><div id="notes"></div>'}}
function draw(){
 if(!uid||!s)return
 if(practice&&s.name&&!Object.hasOwn(s.admins,uid))uid=Object.keys(s.admins)[0]
 if(s.name&&!Object.hasOwn(s.admins,uid))modal.close()
 if(!modal.open)actions=[]
 $('header').innerHTML=btn(icon('Menu'),menu,'','Menu')+'<img src="icon-192.png" width="34" alt=""><strong>'+h(s.name||'Lakshmi Books')+'</strong><small class="version">v'+version+'</small><small>'+(!navigator.onLine?'Offline · ':'')+(recovery?'Recovery':practice?'Sandbox':synced?(postingURL?'Shared':'Pilot'):'Syncing')+'</small>'
 $('nav').innerHTML=''
 const setup=!s.name?'<section><h2>Set up your books</h2>'+btn('Create workspace',()=>dialog('Business setup',field('name','Business name')+field('person','Your full name')+field('currency','Currency code','PHP','text','required pattern="[A-Z]{3}"'),d=>send('Setup',d)),'primary')+'</section>':''
 if(!s.name)s.currency='PHP'
 const sandbox=practice?'<div class="sandboxBar"><small>'+ (localKey===sampleKey?'Sample data · Saved on this device':localKey===previousKey?'Previous sample books · This device only':'My local books · This device only')+'</small>'+btn(localKey===sampleKey?'My local books':'Sample books',()=>openSandbox(localKey===sampleKey?originalKey:sampleKey),'active')+'</div>':''
 if(s.name&&!Object.hasOwn(s.admins,uid)){$('header').innerHTML='';main.innerHTML='<section>Ask an administrator to activate your user ID. '+btn('Sign out',logout)+'</section>';return}
 $('nav').innerHTML=tabs.filter(p=>!recovery||p!=='Drafts').map(p=>btn(icon(p)+pageLabel(p),()=>go(p),p===page?'active':'')).join('')
 $('nav').querySelector?.('.active')?.setAttribute?.('aria-current','page')
 const cashPanel=page==='Home'&&main.querySelector?.('#dashboardCash')
 if(cashPanel)cashExpanded=cashPanel.open
 const pending=requests().filter(r=>r.state==='Pending').length;main.innerHTML=sandbox+setup+(s.audit.some(e=>e.invalid)?'<p class="warn">History contains invalid events. Review Audit before posting.</p>':'')+(recovery?btn('Read-only · Exit recovery',()=>location.reload(),'warn'):'')+(pending&&page!=='Approvals'?btn(pending+' pending approvals',()=>go('Approvals'),'warn'):'')+'<div class="topline pageTitle">'+(tabs.includes(page)?'':btn(icon('Back'),()=>go('Home'),'iconButton','Back to home'))+'<h1 class="grow">'+h(pageLabel(page))+'</h1></div>'+views[page]()
}
const schemas={
 Business:{name:'Business name',structure:'Registration type',start:['Opening date','date'],industry:'Industry'},
 Contributor:{name:'Full name',capital:['Cash contribution · planned','number'],ownership:['Ownership %','number'],profit:['Profit share %','number'],loss:['Loss share %','number'],admin:['Linked administrator',()=>[['','None'],...Object.entries(s.admins)]]},
 Responsibility:{name:'Task',admin:['Assigned administrator',()=>Object.entries(s.admins)]},
 'Financial account':{name:'Account name',type:['Type',['Bank','Cash','Wallet','Other']],reference:'Reference or nickname'},
 'Sales channel':{name:'Channel name',method:['Recording',['Individual','Daily consolidated','Import']],stock:['Inventory',['Separate','Shared']]},
 Settings:{name:'Policy name',value:'Value or instructions',frequency:['Review',['Weekly','Monthly','Quarterly','Yearly','As needed']]}
}
function edit(kind,d={}){
 const fields=Object.entries(schemas[kind]).map(([k,o])=>{
 let [label,type]=Array.isArray(o)?o:[o,'text']
 if(typeof type==='function')type=type()
 return field(k,label,d[k],type,type==='number'?'required min="0" step="0.01"':k==='name'||kind==='Responsibility'?'required':'')
 }).join('')
 dialog(kind,fields,x=>send(kind,{...x,key:d.key||(kind==='Business'?'profile':crypto.randomUUID())}))
}
function configuration(){
 return Object.keys(schemas).map(kind=>{
 const list=Object.values(s.records[kind]||{})
 return '<section><details><summary>'+h(kind)+' · '+list.length+'</summary>'+list.map(d=>row(d.name,Object.entries(d).filter(([k,v])=>!['key','name'].includes(k)&&v).map(([k,v])=>k+': '+(k==='admin'?s.admins[v]||'Inactive':v)).join(' · '),btn('Edit',()=>edit(kind,d)))).join('')+(kind==='Business'&&list.length?'':btn('+ Add '+kind,()=>edit(kind),'active'))+'</details></section>'
 }).join('')
}
menus.push('Configuration')
views.Configuration=configuration
menus.push('Approvals','Policies','Audit')
tabs.splice(1,0,'Approvals')
const requests=()=>Object.values(s.requests).reverse()
function describe(d){
 return Object.entries(d).filter(([k,v])=>v&&!['key','id','uid'].includes(k)).map(([k,v])=>'<p><small>'+h(k)+'</small>'+h(typeof v==='object'?JSON.stringify(v):['admin','absent','beneficiary'].includes(k)?s.admins[v]||'Inactive':v)+'</p>').join('')
}
function decision(r){
 const vote=(decision,reason='')=>send('Vote',{id:r.id,decision,reason})
 let controls=''
 if(r.state==='Pending'){
 if(uid===r.actor)controls=btn('Follow up',async()=>{await send('Reminder',{id:r.id});modal.close();draw()})
 else if(!r.votes.includes(uid)&&eligibleNow(s,r,uid)){
 controls=btn('Reject',()=>dialog('Reject request',field('reason','Reason'),d=>vote('Reject',d.reason),'Reject'),'danger')+btn('Approve',async()=>{await vote('Approve');modal.close();draw()},'primary')
 }
 }else if(uid===r.actor&&r.state!=='Approved'){
 controls=btn('Revise and resubmit',()=>revise(r),'primary')
 }
 dialog(r.kind+' · '+r.state,(r.kind==='Journal'?describe({...r.data,lines:null})+journalDetails(r.data):details(r.data))+'<p>'+h(r.reason)+'</p><small>Approved by '+h(r.votes.map(a=>s.admins[a]).join(', ')||'nobody yet')+'</small>'+controls)
}
function revise(r){
 if(Object.hasOwn(forms,r.kind))return operation(r.kind,r.data)
 if(Object.hasOwn(catalog,r.kind))return catalogForm(r.kind,r.data)
 if(r.kind==='CSV import')return importFile(r.data.table)
 if(r.kind==='Journal')return entry(r.data)
 if(schemas[r.kind])return edit(r.kind,r.data)
 if(r.kind==='Administrator')return admin(r.data.uid,r.data.name)
 if(r.kind==='Exception')return exception(r.data)
 policy(r.data)
}
views.Approvals=()=>requests().map(r=>row('#'+r.seq+' · '+r.kind+' · '+(r.data.name||r.data.sku||r.data.target||r.data.reason||''),r.state+' · '+r.votes.length+'/'+r.required+' · '+(s.admins[r.actor]||'Former admin')+(r.followup?' · Follow-up '+new Date(r.followup).toLocaleString():''),btn('Review',()=>decision(r),'active'))).join('')||'<section>No requests yet.</section>'
function policy(d={}){
 dialog('Approval policy',field('target','Activity',d.target,[...Object.keys(schemas),'Journal',...kinds()])+field('count','Required votes · 0 means all eligible',d.count||0,'number')+field('threshold','Minimum amount · below this requires all',d.threshold||0,'number','required min="0" step=".01"'),x=>send('Policy',x),'Submit')
}
function exception(d={}){
 dialog('Temporary absence',field('absent','Unavailable administrator',d.absent,Object.entries(s.admins).filter(([a])=>a!==uid))+field('reason','Reason',d.reason)+field('until','Until (local time)','','datetime-local'),x=>send('Exception',{...x,until:new Date(x.until).toISOString()}),'Submit')
}
views.Policies=()=>'<section>All eligible administrators approve in any order unless a policy applies. Requesters and identified beneficiaries cannot vote.</section>'+btn('New policy',()=>policy(),'primary')+btn('Temporary absence',()=>exception())+Object.values(s.policies).map(p=>row(p.target,(+p.count||'All')+' votes from '+p.threshold,btn('Edit',()=>policy(p)))).join('')+Object.values(s.exceptions).map(x=>row(s.admins[x.absent],x.reason+' · '+x.until)).join('')
views.Audit=()=>s.audit.slice().reverse().map(e=>row('#'+e.seq+' · '+(e.invalid?'Ignored invalid event':e.kind),new Date(e.at).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+' · '+(s.admins[e.actor]||'Former administrator'),btn('Details',()=>dialog('Event #'+e.seq,'<p>'+h(JSON.stringify(e))+'</p>')))).join('')
schemas.Account={name:'Account name',code:'Unique account code',type:['Classification',['Asset','Liability','Equity','Revenue','Cost of sales','Expense']]}
menus.push('Journal','Ledger')
tabs.splice(2,0,'Ledger')
const formats=new Map()
function money(n){
 if(!formats.has(s.currency))formats.set(s.currency,new Intl.NumberFormat('en-PH',{style:'currency',currency:s.currency,minimumFractionDigits:2,maximumFractionDigits:2}))
 return formats.get(s.currency).format(n/100)
}
const accounts=()=>Object.values(s.records.Account||{}).sort((a,b)=>a.code.localeCompare(b.code))
const accountName=id=>{const a=s.records.Account?.[id];return a?a.code+' · '+a.name:'Unknown'}
function entry(d={}){
 if(accounts().length<2)return dialog('Chart of accounts','Add and approve two accounts first.'+btn('Add account',()=>edit('Account'),'active'))
 const today=dayKey()
 function line(l={}){
 return '<section class="line">'+field('account','Account',l.account,accounts().map(a=>[a.key,accountName(a.key)]))+'<div class="row">'+['debit','credit'].map(k=>field(k,k==='debit'?'Debit':'Credit',l[k],'number','step=".01" min="0" inputmode="decimal"')).join('')+btn('×',e=>{},'danger remove','Remove line')+'</div></section>'
 }
 function read(){
 const form=modal.querySelector('form')
 return {name:form.elements.namedItem('name').value,date:form.date.value,beneficiary:form.beneficiary.value,lines:[...form.querySelectorAll('.line')].map(l=>Object.fromEntries([...l.querySelectorAll('input[name],select')].map(x=>[x.name,x.value])))}
 }
 function update(){
 const x=read(),sum=k=>x.lines.reduce((a,l)=>a+Math.round(Number(l[k])*100),0)
 $('#total').textContent='Debit '+money(sum('debit'))+' · Credit '+money(sum('credit'))
 }
 dialog('Journal entry',field('date','Posting date',d.date||today,'date')+field('name','Description',d.name)+field('beneficiary','Personal beneficiary',d.beneficiary,[['','None'],...Object.entries(s.admins)],'')+'<div id="lines">'+(d.lines||[{},{}]).map(line).join('')+'</div>'+btn('+ Line',()=>{$('#lines').insertAdjacentHTML('beforeend',line());update()})+btn('Save draft',async()=>{
 const a=await draftStore(),journal=read();a.push({name:journal.name||'Journal draft',journal});await draftStore(a);modal.close();toast('Saved on device');draw()
 })+'<p id="total"></p>',async()=>{
 const x=read()
 x.amount=(totals(s,x)/100).toFixed(2)
 await send('Journal',x)
 },'Submit')
 $('#lines').onclick=e=>{if(e.target.closest('.remove')){e.target.closest('.line').remove();update()}}
 modal.querySelector('form').oninput=update;update()
}
function journalDetails(j){
 return j.lines.map(l=>row(accountName(l.account),(+l.debit?'Debit ':'Credit ')+money(cents(+l.debit?l.debit:l.credit)))).join('')
}
views.Journal=()=>btn('New entry',()=>entry(),'primary')+btn('Chart of accounts',()=>go('Ledger'))+(s.entries.slice().reverse().map(j=>row(j.number+' · '+j.name,displayDate(j.date)+' · '+money(cents(j.amount)),btn('View',()=>dialog(j.number,journalDetails(j))))).join('')||'<section>No approved entries yet.</section>')
function ledger(){
 const groups=new Map(schemas.Account.type[1].map(type=>[type,[]]))
 const lines=new Map()
 for(const j of s.entries.slice().sort((a,b)=>a.date.localeCompare(b.date))){
  for(const l of j.lines){
   if(!lines.has(l.account))lines.set(l.account,[])
   lines.get(l.account).push({j,l})
  }
 }
 for(const a of accounts()){
  let balance=0
  const list=(lines.get(a.key)||[]).map(({j,l})=>{
   const delta=cents(l.debit)-cents(l.credit);balance+=delta
   return row(displayDate(j.date)+' · '+j.number+' · '+j.name,(delta>0?'Dr ':'Cr ')+money(Math.abs(delta))+' · Balance '+money(Math.abs(balance))+(balance<0?' Cr':' Dr'))
  })
  groups.get(a.type).push('<details><summary>'+h(accountName(a.key))+'<small>'+money(Math.abs(balance))+(balance<0?' Cr':' Dr')+'</small></summary>'+btn('Edit account',()=>edit('Account',a))+list.join('')+'</details>')
 }
 const items=Array.from(groups,([type,rows])=>rows.length?'<section class="chartGroup"><details><summary>'+h(type)+' · '+rows.length+'</summary>'+rows.join('')+'</details></section>':'')
 return btn('New entry',()=>entry(),'primary')+btn('Journal',()=>go('Journal'))+btn('+ Account',()=>edit('Account'))+'<h2>Chart of accounts</h2>'+ (items.join('')||'<section>Add your accounts to begin.</section>')
}
views.Ledger=ledger
const modules=['Products']
function pick(k){
 if(Object.hasOwn(choices,k))return extraOptions(k)
 if(k==='sku')return rows(s,'Product').map(p=>[p.sku,p.sku+' · '+p.name+' '+p.variation])
 if(k==='supplier')return options(s,'Supplier')
 if(k==='channel')return options(s,'Sales channel')
}
const labels={price:'Selling price',variation:'Variation',conversion:'Base units per pack',minimum:'Low stock at',unit:'Base unit',pack:'Purchase unit',sku:'SKU'}
function inputs(keys,d,table){
 return keys.map(k=>{
 if(k==='amount'&&table==='Minimum gross margin')return field(k,'Gross margin (%)',d.amount,'number','required min="0.01" max="100" step=".01"')
 if(k==='offset'&&table==='Recurring transaction')return field(k,'Expense or deposit offset',d[k],[['','Select'],...extraOptions(k)])
 if(k==='reserve')return field(k,labels.reserve,d.reserve??0,'number','required min="0" max="100" step=".01"')
 const choices=pick(k), optional=['contact','notes','barcode','variation','brand','pack'].includes(k)||table==='Product'&&k==='supplier'
 if(k==='due')return field(k,'Due date',d.due,'date')
 if(k==='beneficiary'&&table!=='Withdrawal')return field(k,'Team member',d.beneficiary,Object.entries(s.admins))
 const label=labels[k]||k[0].toUpperCase()+k.slice(1)
 const val=d[k]??({conversion:1,minimum:0,orders:1})[k]??''
 if(choices&&!(k==='sku'&&table==='Product'))return field(k,label,val,[['',optional?'None':'Select'],...choices],optional?'':'required')
 const numeric=['price','minimum','conversion','quantity','amount','orders','actual'].includes(k)
 return field(k,label,val,numeric?'number':'text',(optional?'':'required ')+(numeric?'min="0" step="'+(['price','amount','actual'].includes(k)?'.01':'1')+'"':'maxlength="150"')+(table==='Product'&&d.key&&['sku','unit'].includes(k)?' readonly':''))
 }).join('')
}
function catalogForm(k,d={}){
 dialog(k,inputs(catalog[k],d,k),x=>send(k,{...x,key:d.key||crypto.randomUUID()}),'Submit')
}
function download(k,template){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([encodeCSV(template?{records:{}}:s,k)],{type:'text/csv;charset=utf-8'}))
 a.download=k.toLowerCase()+(template?'-template':'')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function importFile(k){
 dialog('Import '+k,'<p>UTF-8 CSV · up to 500 rows. Merge replaces matched records by SKU, supplier name or SKU and channel. Use existing supplier and channel names.</p>'+field('mode','Import mode','Add',['Add','Merge'])+'<input required type="file" accept=".csv,text/csv,.tsv"><div id="preview"></div>',async()=>{
 const file=modal.querySelector('input').files[0]
 check(file&&file.size<=500000,'Choose a CSV under 500 KB')
 const data=parseCSV(s,k,await file.text(),modal.querySelector('select').value)
 if(await ask('Submit '+data.name+' including '+Object.keys(data.previous).length+' replacements?'))await send('CSV import',data)
 else throw Error('Import cancelled')
 },'Submit batch')
 modal.querySelector('form').onchange=async ()=>{
 const file=modal.querySelector('input').files[0]
 if(!file)return
 try{check(file.size<=500000,'Choose a CSV under 500 KB');const data=parseCSV(s,k,await file.text(),modal.querySelector('select').value);$('#preview').innerHTML='<b>'+h(data.name)+'</b>'+data.rows.map(r=>row((data.previous[r.key]?'Update · ':'New · ')+(r.sku||r.name),r.price||r.name)).join('');modal.querySelector('.error').textContent=''}catch(err){$('#preview').innerHTML='';error(err)}
 }
}
views.Products=()=>Object.keys(catalog).map(k=>'<section><details '+(k==='Product'?'open':'')+'><summary>'+k+' · '+rows(s,k).length+'</summary>'+btn('+ Add',()=>catalogForm(k),'primary')+btn('Template',()=>download(k,true))+btn('Import',()=>importFile(k))+btn('Export',()=>download(k,false))+field('filter','Search','','search','')+'<div>'+rows(s,k).map(r=>row([r.sku,r.name,r.variation].filter(Boolean).join(' · '),k==='Supplier'?r.contact:(r.channel?s.records['Sales channel'][r.channel].name+' · ':'')+money(cents(r.price)),btn('Edit',()=>catalogForm(k,r)))).join('')+'</div></details></section>').join('')
document.addEventListener('input',e=>{
 if(e.target.name==='filter')for(const el of e.target.closest('label').nextElementSibling.children)el.style.display=el.textContent.toLowerCase().includes(e.target.value.toLowerCase())?'':'none'
})
Object.assign(labels,{amount:'Total amount',inventory:'Inventory asset account',offset:'Offset account',destination:'Destination channel',measure:'Quantity expressed in'})
const choices={inventory:'Asset',offset:'*',destination:'Sales channel',measure:['Base','Pack']}
function extraOptions(k){
 const list=choices[k]
 if(Array.isArray(list))return list
 if(typeof list==='function')return list()
 if(list==='Sales channel')return options(s,list)
 if(list)return accounts().filter(a=>list==='*'||a.type===list).map(a=>[a.key,accountName(a.key)])
}
function todayLocal(){return dayKey()}
function operation(k,d={}){
 const sale=groups.Sales.includes(k)||k==='Online order'
 const body=field('date','Date',d.date||todayLocal(),'date')+field('name','Unique reference',d.name)+inputs(forms[k],d,k)
 dialog(k,body+(sale?'<div id="basket">'+(d.items||[{}]).map(saleLine).join('')+'</div>'+btn('+ Product',()=>{$('#basket').insertAdjacentHTML('beforeend',saleLine());estimate()}):'')+'<div id="outstanding"></div><p id="estimate"></p>',async x=>{
  if(k==='Profit allocation'){
   const plan=simulate(s,s.closed?.[x.periodId],x.reserve),part=plan.shares.find(a=>a.id===x.contributor)
   x.snapshot=JSON.stringify(plan);x.amount=(part.amount/100).toFixed(2);x.beneficiary=part.admin
  }
  if(x.allocation){const a=s.allocations[x.allocation];x.beneficiary=a.beneficiary;x.contributor=a.contributor}
  if(k==='Close period')Object.assign(x,closeChecks(s,bounds(x.frequency,x.date)))
  if(isCount(k)){x.pending=new FormData(form).getAll('unmatched');delete x.unmatched;const r=reconcile(s,x);Object.assign(x,{book:r.book,variance:r.variance,transit:r.transit,amount:(Math.abs(r.variance)/100).toFixed(2)})}
  if(k==='Adjust variance'){const r=Object.values(s.reviews).find(v=>v.id===x.review);x.amount=(Math.abs(r.remaining)/100).toFixed(2);x.date=r.date}
  if(k==='Physical count'){
   const old=stock(s,x.sku,x.channel)
   x.expected=String(old.quantity);x.valuation=String(old.value)
  }
  if(k==='Contribution')x.beneficiary=s.records.Contributor[x.contributor].admin||''
  if(x.claim||x.advanceId)x.beneficiary=s.open[x.claim||x.advanceId].party
  if(sale)Object.assign(x,quote(s,{...x,items:readItems()}))
  await send(k,x)
 },'Submit')
 const form=modal.querySelector('form')
 function estimate(){
  const x=Object.fromEntries(new FormData(form)),p=product(s,x.sku)
  if(sale){
   const items=readItems()
   modal.querySelectorAll('.saleLine').forEach((el,i)=>{const l=items[i];el.querySelector('small').textContent=l.sku&&x.channel?money(cents(price(s,l.sku,x.channel)))+' each · '+stock(s,l.sku,x.channel).quantity+' on hand':''})
   try{$('#estimate').textContent='Total '+money(cents(quote(s,{...x,items}).amount))}catch{$('#estimate').textContent='Choose a product and quantity'}
  }
  if(p&&x.channel){
   const old=stock(s,x.sku,x.channel)
   $('#estimate').textContent=old.quantity+' '+p.unit+' available · '+p.conversion+' per pack'+(k==='Physical count'?' · Variance '+(+x.quantity-old.quantity):'')
  }
 }
 if(sale)$('#basket').onclick=e=>{if(e.target.closest('.cut')){e.target.closest('.saleLine').remove();estimate()}}
 if(k==='Profit allocation'){form.oninput=()=>previewPlan(form);previewPlan(form);return}
 if(k==='Close period'){form.oninput=()=>closePreview(form);closePreview(form);return}
 if(isCount(k)){form.oninput=e=>recPreview(form,k,['financial','date'].includes(e.target.name));recPreview(form,k,true)}else{form.oninput=estimate;estimate()}
 if(k==='Adjust variance'){form.date.readOnly=true;refreshPicker(form.date);form.review.onchange=()=>{const r=Object.values(s.reviews).find(v=>v.id===form.review.value);if(r){form.date.value=r.date;refreshPicker(form.date)}}}
}
function activity(group){
 return (s.operations||[]).filter(o=>groups[group].includes(o.kind)).reverse().map(o=>row(o.data.name,o.kind+' · '+displayDate(o.data.date),btn('Details',()=>dialog(o.kind,details(o.data)+describe({movements:o.movements}))))).join('')
}
function details(d){
 const out={}
 for(const [k,v] of Object.entries(d)){
 if(['book','variance','transit','valuation'].includes(k)&&Number.isFinite(v)){out[k]=money(v);continue}
 if(k==='snapshot'||k==='last')continue
 if(k==='pending'&&Array.isArray(v)){out['Outstanding items']=v.map(id=>s.entries.find(j=>j.id===id)?.name||'Unknown').join(', ')||'None';continue}
 const o=pick(k)?.find(item=>Array.isArray(item)&&item[0]===v)
 out[labels[k]||k]=o?o[1]:v
 }
 return describe(out)
}
function inventory(){
 return Object.values(s.stock||{}).map(x=>{
 const p=product(s,x.sku),channel=s.records['Sales channel'][x.channel].name
 return row(p.name+' · '+p.sku+' · '+channel,x.quantity+' '+p.unit+' · '+money(x.value)+' · Avg '+money(x.quantity?Math.round(x.value/x.quantity):0),x.quantity<=+p.minimum?'<small class="warn">Low stock</small>':'')
 }).join('')||'<section>Receive stock to start tracking allocations.</section>'
}
const summaries={Inventory:inventory}
for(const group of Object.keys(groups)){
 modules.push(group)
 views[group]=()=>'<section class="actions">'+groups[group].map(k=>btn(k,()=>operation(k),'active')).join(' ')+'</section>'+summaries[group]()+'<h2>Approved activity</h2>'+activity(group)
}
Object.assign(choices,{
 financial:()=>options(s,'Financial account'),toFund:()=>options(s,'Financial account'),asset:'Asset',equity:'Equity',
 contributor:()=>options(s,'Contributor'),beneficiary:()=>[['none','External payee'],...Object.entries(s.admins)]
})
Object.assign(labels,{financial:'Financial account',toFund:'Receiving account',asset:'Cash or bank ledger',equity:'Equity account',beneficiary:'Beneficiary'})
summaries.Treasury=()=>btn('Add financial account',()=>edit('Financial account'))+btn('Add contributor',()=>edit('Contributor'))+rows(s,'Financial account').map(a=>row(a.name,s.funds?.[a.key]?money(balance(s,s.funds[a.key])):'Link an asset account')).join('')+rows(s,'Contributor').map(c=>row(c.name,'Contributed '+money((s.operations||[]).filter(o=>o.kind==='Contribution'&&o.data.contributor===c.key).reduce((n,o)=>n+cents(o.data.amount),0)))).join('')
const party=o=>o.type==='bill'?o.party:s.admins[o.party]||'Former administrator'
Object.assign(choices,{expense:'Expense',payable:'Liability',advance:'Asset'})
for(const type of ['bill','claim','advanceId'])choices[type]=()=>Object.values(s.open||{}).filter(x=>x.type===type&&x.remaining).map(x=>[x.id,x.ref+' · '+party(x)+' · '+money(x.remaining)])
Object.assign(labels,{payable:'Payables account',advanceId:'Outstanding advance',due:'Due date',advance:'Advance asset'})
summaries.Spending=()=>'<h2>Outstanding balances</h2>'+(Object.values(s.open||{}).filter(x=>x.remaining).map(x=>row(x.ref+' · '+party(x),money(x.remaining)+' · '+(x.type==='advanceId'?'Advance':x.type)+' '+x.due)).join('')||'<small>All settled</small>')
Object.assign(choices,{revenue:'Revenue',cogs:'Cost of sales'})
Object.assign(labels,{orders:'Order count',revenue:'Revenue account',cogs:'COGS account'})
summaries.Sales=()=>'<section>Approved sales · '+money((s.operations||[]).filter(o=>groups.Sales.includes(o.kind)).reduce((n,o)=>n+cents(o.data.amount),0))+'</section>'
function saleLine(l={}){
 return '<section class="saleLine">'+field('item','Product',l.sku,[['','Select'],...pick('sku')])+field('qty','Base units',l.quantity||1,'number','required min="1" step="1"')+'<small></small>'+btn('Remove line',()=>{},'danger cut')+'</section>'
}
function readItems(){
 return [...modal.querySelectorAll('.saleLine')].map(el=>({sku:el.querySelector('select').value,quantity:el.querySelector('[name=qty]').value}))
}
Object.assign(choices,{
 receivable:'Asset',tax:'Asset',restock:['Yes','No'],
 order:()=>Object.values(s.orders||{}).map(o=>[o.id,o.name+' · '+money(outstanding(o))])
})
Object.assign(labels,{receivable:'Marketplace receivable',tax:'Withholding tax asset',restock:'Returned to saleable stock?',order:'Order or daily batch',orders:'Number of orders'})
summaries.Marketplace=()=>'<h2>Settlement reconciliation</h2>'+(
 Object.values(s.orders||{}).reverse().map(o=>{
  const left=outstanding(o)
  return '<section><details><summary>'+h(o.name)+' · '+(left>0?'Pending ':left<0?'Due back ':'Reconciled ')+money(Math.abs(left))+'</summary>'+
  row('Gross · '+o.orders+' orders',money(o.gross))+row('Withholding tax',money(o.withheld))+row('Refunds',money(o.refunds))+row('Other deductions',money(o.fees))+row('Expected proceeds',money(left+o.paid))+row('Net paid',money(o.paid))+btn('Payout',()=>operation('Payout',{order:o.id}),'active')+btn('Refund',()=>operation('Refund',{order:o.id}))+'</details></section>'
 }).join('')||'<section>Enter an online order or a daily batch to track proceeds.</section>')
let period={from:'',to:todayLocal()}
function rangeButton(){
 return btn((period.from?displayDate(period.from):'Beginning')+' – '+displayDate(period.to),()=>dialog('Reporting dates',field('from','From · optional',period.from,'date','')+field('to','Through',period.to,'date'),d=>{
 check(d.from<=d.to,'Check date range');period=d
 },'Apply'),'active')
}
function dashboard(){
 const f=financials(s,period.from,period.to)
 const trend=Object.entries(f.months).sort().slice(-12)
 const max=Math.max(1,...trend.map(([,n])=>Math.abs(n)))
 const tiles=[['Net sales',f.revenue],['Gross profit',f.gross],['Cash position',f.cash],['Inventory value',f.inventory]]
 return rangeButton()+btn('Reports',()=>go('Reports'))+'<section class="hero"><small>'+h(s.name)+' · NET PROFIT</small><b>'+money(f.profit)+'</b>'+(f.revenue>0?(100*f.profit/f.revenue).toFixed(1)+'% margin':'No positive sales')+'</section><div class="grid metrics">'+tiles.map(([label,n])=>'<article><small>'+label+'</small><strong>'+money(n)+'</strong></article>').join('')+'</div><section class="trend"><h2>Sales by month</h2>'+(trend.map(([m,n])=>'<div class="row"><small>'+m+'</small><meter class="grow" aria-label="Sales magnitude" min="0" max="'+max+'" value="'+Math.abs(n)+'"></meter>'+money(n)+'</div>').join('')||'<small>No posted revenue in this period.</small>')+'</section><details id="dashboardCash" '+(cashExpanded?'open':'')+'><summary>Cash accounts · '+displayDate(period.to)+'</summary>'+(f.funds.map(a=>row(a.name,money(a.end))).join('')||'<p>Link your bank and cash accounts in Treasury.</p>')+'</details>'
}
let selected=reports[0]
function statement(title,table,dates=period){
 const subtitle=s.name+' · '+s.currency+' · '+(dates.from||'Beginning')+' – '+dates.to
 const display=table.map(r=>r.map(v=>typeof v==='number'?(v/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):v))
 function save(type){
  const a=document.createElement('a')
  a.download=title+'-'+dates.to+'.'+type
  const data=type==='pdf'?pdf(title,subtitle,display):csv([[title],[subtitle],...table])
  a.href=URL.createObjectURL(new Blob([data],{type:type==='pdf'?'application/pdf':'text/csv;charset=utf-8'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 return '<section><small>'+h(subtitle)+'</small>'+btn('PDF',()=>save('pdf'),'active')+btn('CSV',()=>save('csv'))+'<div class="sheet" tabindex="0" role="region" aria-label="Scrollable financial report"><table>'+display.map(r=>'<tr>'+r.map(v=>'<td>'+h(v)+'</td>').join('')+'</tr>').join('')+'</table></div></section>'
}
modules.push('Reports')
views.Reports=()=>rangeButton()+field('report','Report',selected,reports)+statement(selected,report(s,selected,period.from,period.to))
document.addEventListener('change',e=>{if(e.target.name==='report'){selected=e.target.value;draw()}})
const isCount=k=>['Bank reconciliation','Weekly cash count'].includes(k)
function recPreview(form,k,reset){
 const d=Object.fromEntries(new FormData(form))
 if(!d.financial)return
 if(reset&&k==='Bank reconciliation'){
  $('#outstanding').innerHTML='<p>Tick only items missing from the statement.</p>'+cashLines(s,d.financial,d.date).map(l=>'<label class="row"><input type="checkbox" name="unmatched" value="'+h(l.id)+'">'+h(l.date+' · '+l.name+' · '+money(l.value))+'</label>').join('')
 }
 d.pending=new FormData(form).getAll('unmatched')
 const r=reconcile(s,d)
 $('#estimate').textContent='Book '+money(r.book)+' · Outstanding '+money(r.transit)+' · Difference '+money(r.variance)
}
Object.assign(labels,{actual:'Count or statement balance',review:'Unresolved difference'})
const fundName=id=>s.records['Financial account']?.[id]?.name||'Account'
choices.review=()=>Object.values(s.reviews||{}).filter(r=>r.remaining).map(r=>[r.id,fundName(r.financial)+' · '+r.date+' · '+money(r.remaining)])
summaries.Reconciliation=()=>'<h2>Latest checks</h2>'+rows(s,'Financial account').map(a=>{
 const r=s.reviews?.[a.key]
 if(!r)return row(a.name,'No count recorded')
 if(reconcile(s,r).book!==r.book+(r.variance-r.remaining))return row(a.name,'Activity changed · recheck '+r.date)
 const overdue=Date.parse(todayLocal())-Date.parse(r.date)>=7*86400000
 return row(a.name,displayDate(r.date)+' · '+(r.remaining?money(r.remaining)+' difference':'Balanced')+(overdue?' · Review due':''),r.remaining?btn('Adjust',()=>operation('Adjust variance',{date:r.date,review:r.id}),'warn'):'')
}).join('')+'<h2>Inventory discrepancies</h2>'+(s.operations||[]).filter(o=>o.kind==='Physical count'&&o.movements.length).map(o=>row(o.data.sku+' · '+o.data.date,'Count '+o.data.quantity+' · Change '+o.movements[0].qty+' · '+money(o.movements[0].value))).join('')
Object.assign(labels,{frequency:'Period containing selected date',periodId:'Locked period',reason:'Reason or review notes'})
choices.frequency=['Monthly','Quarterly','Annual']
choices.periodId=()=>Object.values(s.closed||{}).map(p=>[p.id,p.frequency+' · '+displayDate(p.from)+' – '+displayDate(p.to)])
function closePreview(form){
 const x=Object.fromEntries(new FormData(form))
 if(!x.frequency||!x.date)return
 const p=bounds(x.frequency,x.date),info=closeChecks(s,p)
 $('#estimate').textContent=displayDate(p.from)+' – '+displayDate(p.to)+' · '+info.entries+' journals · '+info.waiting+' pending · '+info.unresolved+' unresolved'
}
summaries.Closing=()=>'<h2>Locked periods</h2><small>Each overlapping lock requires its own approved reopening.</small>'+Object.values(s.closed||{}).map(p=>row(p.frequency,displayDate(p.from)+' – '+displayDate(p.to),btn('Reopen',()=>operation('Reopen period',{periodId:p.id})))).join('')
const person=id=>s.records.Contributor?.[id]?.name||'Participant'
labels.reserve='Retain in business (%)'
labels.allocation='Approved allocation'
choices.allocation=()=>Object.values(s.allocations||{}).filter(x=>x.remaining).map(x=>[x.id,person(x.contributor)+' · '+x.name+' · '+money(x.remaining)])
function previewPlan(form){
 const d=Object.fromEntries(new FormData(form))
 try{
  const plan=simulate(s,d.periodId==='preview'?{from:period.from||'0001-01-01',to:period.to}:s.closed?.[d.periodId],d.reserve)
  $('#estimate').innerHTML='<b>Profit '+money(plan.profit)+'</b><br>Retain '+money(plan.kept)+' · Distribute '+money(plan.pool)+plan.shares.map(x=>row(x.name+' · '+x.bp/100+'%',money(x.amount))).join('')
 }catch(e){$('#estimate').textContent=e.message}
}
function simulateDialog(){
 dialog('Profit simulator',field('periodId','Period','preview',[['preview',(period.from?displayDate(period.from):'Beginning')+' – '+displayDate(period.to)],...choices.periodId()])+inputs(['reserve'],{},'Simulation')+'<div id="estimate"></div>')
 modal.querySelector('form').oninput=e=>previewPlan(e.currentTarget);previewPlan(modal.querySelector('form'))
}
let statementId=''
summaries.Distributions=()=>{
 const list=options(s,'Contributor')
 if(!list.some(([id])=>id===statementId))statementId=list[0]?.[0]||''
 return btn('Simulate profit sharing',simulateDialog,'primary')+
 Object.values(s.plans||{}).map(p=>row(displayDate(p.from)+' – '+displayDate(p.to),'Reserved '+money(p.kept)+' · Distribution pool '+money(p.pool))).join('')+
 Object.values(s.allocations||{}).map(a=>row(person(a.contributor)+' · '+a.name,'Outstanding '+money(a.remaining))).join('')+
 '<h2>Individual statement</h2>'+(statementId?rangeButton()+field('statement','Contributor',statementId,list)+statement('Statement – '+person(statementId),participant(s,statementId,period.from,period.to)):'<p>Configure contributors and profit percentages first.</p>')
}
document.addEventListener('change',e=>{if(e.target.name==='statement'){statementId=e.target.value;draw()}})
function planCards(){
 const list=measures(s,period.to)
 return rangeButton()+'<p>Period to date through '+h(period.to)+'</p>'+list.map(({d,p,target,actual,gap,margin})=>{
  const fmt=n=>n==null?'No revenue':margin?(n/100).toFixed(2)+'%':money(n)
  return row(d.metric+' · '+(d.expense?accountName(d.expense):d.name),displayDate(p.from)+' – '+displayDate(p.to)+' · Actual '+fmt(actual)+' / '+fmt(target),gap==null?'':'<small class="'+(gap<0?'warn':'')+'">'+(gap<0?'Gap ':'Ahead ')+fmt(Math.abs(gap))+'</small>')
 }).join('')+'<small>Approved revisions with the same period, metric and expense account replace the earlier target. Limits are advisory.</small>'
}
summaries.Planning=planCards
modules.push('Insights')
views.Insights=()=>{
 const r=insights(s,period.from,period.to)
 function breakdown(title,data,lookup,channel){
  const header=['Name','Units','Sales','COGS',...(channel?['Fees']:[]),'Profit']
  return '<h2>'+title+'</h2>'+statement(title,[header,...Array.from(data,([key,v])=>[lookup(key),String(v.units),v.sales,v.cost,...(channel?[v.fees]:[]),v.sales-v.cost-v.fees])])
 }
 return rangeButton()+row('Break-even sales',r.breakEven===null?'Insufficient positive margin':money(r.breakEven))+row('Return on contributed capital',r.roi===null?'No recorded contributions':r.roi.toFixed(2)+'% · '+money(r.profit)+' / '+money(r.investment))+
 '<small>Break-even treats operating expenses as fixed and COGS as variable. ROI uses period profit and cumulative contributions including reinvestments.</small>'+
 breakdown('Product gross profit',r.products,k=>k+' · '+product(s,k).name,false)+
 breakdown('Channel contribution',r.channels,k=>s.records['Sales channel'][k].name,true)+
 '<small>Operational sales net of refunds. Channel contribution deducts marketplace fees. Manual journals and shared overhead are excluded from these breakdowns.</small>'
}
Object.assign(choices,{activity:['Expense','Deposit'],cadence:['Weekly','Monthly','Quarterly','Annual'],schedule:()=>Object.entries(s.schedules||{}).filter(([,d])=>!d.cancelled).map(([id,d])=>[id,d.name])})
function dueDialog(o){
 const d=s.schedules[o.id]
 dialog('Submit scheduled '+o.kind,details(d)+'<p>'+h(o.date)+'</p>',()=>send(o.kind,{date:o.date,name:d.name+' · '+o.date,financial:d.financial,[o.kind==='Expense'?'expense':'offset']:d.offset,amount:d.amount,recurring:o.id}),'Submit')
}
function reminders(){
 const today=todayLocal(),due=upcoming(s,today),warnings=alerts(s,today)
 return '<h2>Due transactions</h2>'+(due.map(o=>row(o.name,o.date+' · '+money(cents(o.amount)),btn('Review',()=>dueDialog(o),'active'))).join('')||'<p>Nothing due</p>')+'<h2>Reminders and alerts</h2>'+(warnings.map(x=>row(x)).join('')||'<p>No outstanding alerts</p>')
}
summaries.Automation=reminders
function batch(){
 const list=requests().filter(r=>r.state==='Pending'&&!r.votes.includes(uid)&&eligibleNow(s,r,uid)&&['Expense','Deposit','Cash purchase','Installment','Individual sale','Consolidated sale','Online order'].includes(r.kind))
 dialog('Batch approvals',list.map(r=>'<section><label class="row"><input type="checkbox" name="ids" value="'+h(r.id)+'">'+h(r.kind+' · '+r.data.name+' · '+money(cents(r.data.amount)))+'</label><details><summary>Details</summary>'+details(r.data)+'</details></section>').join('')||'<p>No eligible routine requests.</p>',list.length?async()=>{
  const ids=new FormData(modal.querySelector('form')).getAll('ids')
  check(ids.length>0,'Select requests')
  check(await ask('Approve '+ids.length+' requests together?'),'Cancelled')
  await send('Batch approval',{ids})
 }:null,'Approve selected')
}
const singleApprovals=views.Approvals
views.Approvals=()=>btn('Batch approvals',batch,'active')+singleApprovals()
function automationBadge(){
 const today=todayLocal(),count=upcoming(s,today).length+alerts(s,today).length
 return count?btn(count+' reminders and alerts',()=>go('Automation'),'warn'):''
}
modules.push('Data')
function backupDialog(){
 dialog('Encrypted backup','<p>Includes the shared event history, excluding passwords and local drafts. Keep the passphrase separately.</p>'+field('secret','Passphrase · 12 or more characters','','password')+field('repeat','Repeat passphrase','','password'),async d=>{
  check(d.secret===d.repeat,'Passphrases differ')
  const blob=await archive(events,d.secret)
  const a=document.createElement('a');a.href=URL.createObjectURL(blob)
  a.download='books-'+todayLocal()+'-'+events.length+'.lakshmi';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 },'Download')
}
let recovery=false
function restoreDialog(){
 check(uid&&!practice&&!recovery,'Sign in to restore a backup.')
 dialog('Restore separate copy','<p>Open an isolated, read-only copy for this session. This will not overwrite any books.</p><input type="file" aria-label="Backup" required>'+field('secret','Backup passphrase','','password'),async d=>{
  const f=modal.querySelector('input[type=file]').files[0]
  const b=await recover(await f.arrayBuffer(),d.secret)
  check(await ask('Open '+b.state.name+' · '+b.events.length+' events · '+b.state.entries.length+' journals · '+b.created+'?'),'Cancelled')
  stop?.();recovery=true;practice=false;uid=Object.keys(b.state.admins)[0];resetDashboard();load(b.events)
 },'Verify and open')
}
function historyView(){
 dialog('Configuration history',field('revision','State after event',String(events.length),events.slice().reverse().map(e=>[String(e.seq),'#'+e.seq+' · '+e.kind+' · '+new Date(e.at).toLocaleDateString()]))+'<div id="historical"></div>')
 function show(){
  const a=replay(events.slice(0,Number(modal.querySelector('select').value)))
  $('#historical').innerHTML=Object.entries({Business:a.name,Administrators:a.admins,Policies:a.policies,Targets:a.targets,Links:a.funds,Schedules:a.schedules,...a.records}).map(([k,v])=>'<details><summary>'+h(k)+'</summary><pre>'+h(JSON.stringify(v,null,2))+'</pre></details>').join('')
 }
 modal.querySelector('select').onchange=show;show()
}
views.Data=()=>'<section class="actions">'+btn('Export encrypted backup',backupDialog,'primary')+(!practice&&!recovery&&uid?btn('Restore backup',restoreDialog):'')+btn('Configuration history',historyView)+'</section>'+btn('CSV import and export',()=>go('Products'))
window.addEventListener('storage',e=>{
 if(practice&&e.key===localKey&&e.newValue){
  const list=JSON.parse(e.newValue)
  if(list.length>events.length){load(list);toast('Updated from another tab')}
 }
})
function fitKeyboard(){
 const viewport=window.visualViewport
 if(!viewport||viewport.scale!==1)return
 document.documentElement.style.setProperty('--usable',Math.floor(viewport.height-8)+'px')
 document.documentElement.style.setProperty('--lift',Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px')
}
window.visualViewport?.addEventListener('resize',fitKeyboard)
window.visualViewport?.addEventListener('scroll',fitKeyboard)
fitKeyboard()
window.ononline=window.onoffline=()=>draw()
login()
if(config)connect((user,api)=>{
 cloud=api
 stop?.()
 if(recovery||practice)return
 if(!user){login();return}
 period={from:'',to:todayLocal()}
 if(uid!==user.uid)resetDashboard()
 synced=false;s=null;events=[];modal.close();main.innerHTML='<section role="status">Synchronizing…</section>'
 uid=user.uid;practice=false
 const key='lakshmi.cache.'+config.projectId+'.'+uid
 if(!navigator.onLine&&localStorage.getItem(key))load(JSON.parse(localStorage.getItem(key)))
 stop=cloud.watch((list,initial)=>{
   if(recovery||practice||uid!==user.uid)return
   synced=true
   if(initial)load(list)
   else{extend(s,list);events.push(...list);draw()}
   try{localStorage.setItem(key,JSON.stringify(events))}catch{localStorage.removeItem(key);toast('Offline snapshot unavailable')}
 },err=>{if(!recovery&&!practice&&uid===user.uid){stop?.();localStorage.removeItem(key)
  login()
  if(err.code==='permission-denied'){
   error('Signed in, but this account has no access to the books. Ask an administrator to check the team list and Firestore rules. Your Firebase UID is '+user.uid)
  }else error(err)
  main.querySelector('.practice').insertAdjacentHTML('beforebegin',btn('Sign out of Firebase',logout,'quiet'))
 }})
 }).then(c=>cloud=c).catch(()=>{
 if(!practice&&!recovery){
  main.querySelector('[role=status]')?.remove()
  error('Could not load Firebase. Reconnect and reload the page to sign in.')
 }
})
