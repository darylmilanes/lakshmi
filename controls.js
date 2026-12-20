const pad=n=>String(n).padStart(2,'0')
export function dayKey(d=new Date()){
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
}
export function displayDate(value){
 if(!value)return 'Select date'
 const date=new Date(value.includes('T')?value:value+'T12:00')
 if(!Number.isFinite(date.getTime()))return value
 const text=date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
 return value.includes('T')?text+' · '+date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',hour12:true}):text
}
export function monthGrid(year,month){
 const start=new Date(year,month,1,12),end=new Date(year,month+1,0,12)
 return Array(start.getDay()).fill('').concat(Array.from({length:end.getDate()},(_,i)=>dayKey(new Date(year,month,i+1,12))))
}
function node(tag,text='',cls=''){
 const n=document.createElement(tag)
 n.className=cls;n.textContent=text
 return n
}
function action(text,click,cls=''){
 const b=node('button',text,cls);b.type='button';b.onclick=click;return b
}
function overlay(title,done){
 const d=node('dialog','','picker')
 d.setAttribute('aria-label',title)
 const top=node('div','','topline'),heading=node('h2',title,'grow')
 heading.tabIndex=-1;heading.setAttribute('autofocus','')
 const close=action('×',()=>d.close(),'iconButton')
 close.setAttribute('aria-label','Close')
 top.append(heading,close);d.append(top)
 d.addEventListener('click',e=>{
  if(e.target!==d)return
  const r=d.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
 d.onclose=()=>{d.remove();done?.(d.returnValue)}
 document.body.append(d)
 return d
}
export function ask(message,accept='Continue'){
 return new Promise(resolve=>{
  const d=overlay('Please confirm',v=>resolve(v==='yes'))
  const footer=node('footer','','row')
  footer.append(action('Cancel',()=>d.close()),action(accept,()=>d.close('yes'),'primary'))
  d.append(node('p',message),footer);d.showModal()
 })
}
export function refreshPicker(input){
 const button=input.nextElementSibling
 if(input.tagName==='SELECT'&&button?.classList.contains('productSearch')){button.value=input.value?input.selectedOptions[0].textContent:'';return}
 if(!button?.classList.contains('pick'))return
 const caption=input.tagName==='SELECT'?input.selectedOptions[0]?.textContent||'Select':displayDate(input.value)
 button.firstElementChild.textContent=caption
 button.setAttribute('aria-label',button.dataset.label+', '+caption)
 button.disabled=input.readOnly||input.disabled
}
function commit(input,value,d){
 input.value=value
 refreshPicker(input)
 d.close()
 for(const type of ['input','change'])input.dispatchEvent(new Event(type,{bubbles:true}))
}
let current
export function matchingOptions(items,query,product){
 const words=query.toLowerCase().trim().split(/\s+/)
 return items.filter(o=>(!product||o.value!=='')&&words.every(w=>o.textContent.toLowerCase().includes(w)))
}
export function closeDropdown(){
 if(!current)return
 const {button,panel}=current
 current=null
 button.setAttribute('aria-expanded','false')
 panel.remove()
}
export function bindDropdowns(doc){
 const outside=e=>{
  if(current&&!current.button.contains(e.target)&&!current.panel.contains(e.target))closeDropdown()
 }
 doc.addEventListener('pointerdown',outside,true)
 doc.addEventListener('focusin',e=>{
  outside(e)
  if(e.target.matches('.productSearch')){
   choose(e.target)
   e.target.select()
  }
 })
 doc.addEventListener('input',e=>{
  if(!e.target.matches('.productSearch'))return
  const button=e.target,input=button.previousElementSibling
  input.value=''
  button.removeAttribute('aria-invalid')
  choose(button)
  current?.render(button.value)
 },true)
 doc.addEventListener('close',e=>{
  if(current&&e.target.contains(current.button))closeDropdown()
 },true)
 doc.addEventListener('keydown',e=>{
  if(!current)return
  const {button,panel}=current
  const list=[...panel.querySelectorAll('button:enabled')]
  const i=list.indexOf(e.target)
  if(e.key==='Escape'){
   e.preventDefault();button.focus();closeDropdown()
  }else if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault()
   if(i===0&&e.key==='ArrowUp')(panel.querySelector('input')||button).focus()
   else list[i<0?0:i+(e.key==='ArrowDown'?1:-1)]?.focus()
  }else if(e.key==='Enter'&&e.target.matches('input')){
   e.preventDefault();list[0]?.click()
  }
 })
}
function dropdown(input,button){
 const product=button.matches('.productSearch')
 if(current?.button===button){
  if(!product)closeDropdown()
  return
 }
 closeDropdown()
 const panel=node('div','','dropdown'),list=node('div','','optionList')
 const items=Array.from(input.options)
 function render(term=''){
  list.replaceChildren()
  for(const o of matchingOptions(items,term,product)){
   const b=action(o.textContent,()=>{
    button.focus({preventScroll:true})
    commit(input,o.value,{close:closeDropdown})
   },'option')
   b.setAttribute('aria-pressed',String(o.selected));b.disabled=o.disabled
   list.append(b)
  }
  if(!list.childElementCount)list.append(node('p',product?'No matching products':'No matching options'))
  list.scrollTop=0
 }
 if(!product&&items.length>7){
  const filter=node('input')
  filter.type='search';filter.placeholder='Search options';filter.setAttribute('aria-label','Search options')
  filter.oninput=e=>{e.stopPropagation();render(filter.value)}
  filter.onchange=e=>e.stopPropagation()
  panel.append(filter)
 }
 current={button,panel,render}
 button.setAttribute('aria-expanded','true')
 render(product&&!input.value?button.value:'')
 panel.append(list);button.after(panel)
 button.scrollIntoView({block:'nearest'})
 if(list.getBoundingClientRect().top>window.innerHeight*.65)button.scrollIntoView({block:'center'})
}
function calendar(input,d,marked){
 const timed=input.type==='datetime-local'
 let selected=input.value.slice(0,10)||dayKey(),cursor=new Date(selected+'T12:00')
 cursor.setDate(1)
 const bar=node('div','','topline'),grid=node('div','','calendar'),month=node('strong','','grow')
 month.setAttribute('aria-live','polite')
 function shift(n){cursor.setMonth(cursor.getMonth()+n);render()}
 const prev=action('‹',()=>shift(-1),'iconButton'),next=action('›',()=>shift(1),'iconButton')
 prev.setAttribute('aria-label','Previous month');next.setAttribute('aria-label','Next month')
 bar.append(prev,month,next);d.append(bar,grid)
 const time=node('div','','clock')
 const parts=(input.value.split('T')[1]||'09:00').split(':').map(Number)
 let hour=parts[0],minute=parts[1]
 function clock(){
  const spin=(label,value,step)=>{
   const box=node('div'),up=action('+',()=>step(1)),down=action('−',()=>step(-1))
   up.setAttribute('aria-label','Increase '+label);down.setAttribute('aria-label','Decrease '+label)
   box.append(up,node('strong',value),down);return box
  }
  const hourBox=spin('hour',String(hour%12||12),n=>{hour=(hour+n+24)%24;clock()})
  const minBox=spin('minute',pad(minute),n=>{minute=(minute+n+60)%60;clock()})
  time.replaceChildren(hourBox,node('b',':'),minBox,action(hour>=12?'PM':'AM',()=>{hour=(hour+12)%24;clock()},'active'))
 }
 function render(){
  month.textContent=cursor.toLocaleDateString('en-US',{month:'long',year:'numeric'})
  grid.replaceChildren()
  for(const x of ['Su','Mo','Tu','We','Th','Fr','Sa'])grid.append(node('small',x))
  for(const key of monthGrid(cursor.getFullYear(),cursor.getMonth())){
   if(!key){grid.append(node('span'));continue}
   const b=action(String(+key.slice(-2)),()=>{selected=key;if(timed)render();else commit(input,key,d)},key===dayKey()?'today':'')
   b.setAttribute('aria-label',displayDate(key)+(marked.has(key)?', recorded activity':''))
   b.setAttribute('aria-pressed',String(key===selected))
   if(marked.has(key))b.classList.add('marked')
   grid.append(b)
  }
 }
 render()
 if(marked.size)d.append(node('small','Green dot · Recorded activity'))
 if(timed){clock();time.setAttribute('aria-live','polite');d.append(time)}
 const foot=node('footer','','row')
 if(!input.required)foot.append(action('Clear',()=>commit(input,'',d)))
 foot.append(action('Today',()=>{selected=dayKey();cursor=new Date(selected+'T12:00');cursor.setDate(1);render();if(!timed)commit(input,selected,d)}))
 if(timed)foot.append(action('Apply',()=>commit(input,selected+'T'+pad(hour)+':'+pad(minute),d),'primary'))
 d.append(foot)
}
export function choose(button,marked=new Set()){
 const input=button.previousElementSibling
 if(input.readOnly||input.disabled)return
 if(input.tagName==='SELECT')return dropdown(input,button)
 const d=overlay(button.dataset.label)
 calendar(input,d,marked)
 d.showModal()
}
export function validateForm(form){
 for(const input of form.elements){
  if(!input.willValidate||input.validity.valid)continue
  const target=input.hidden?input.nextElementSibling:input
  const label=input.closest('.field')?.firstChild?.textContent?.trim()||input.name||'Field'
  const v=input.validity
  const message=v.valueMissing?'is required':v.rangeUnderflow?'must be at least '+input.min:v.rangeOverflow?'must be at most '+input.max:'needs a valid value'
  target.setAttribute('aria-invalid','true')
  target.scrollIntoView({block:'center'})
  throw Error(label+' '+message+'.')
 }
}
