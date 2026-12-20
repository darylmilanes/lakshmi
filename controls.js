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
function options(input,d){
 const list=node('div','','optionList')
 const items=Array.from(input.options)
 function render(term=''){
  list.replaceChildren()
  for(const o of items){
   if(!o.textContent.toLowerCase().includes(term.toLowerCase()))continue
   const b=action(o.textContent,()=>commit(input,o.value,d),'option')
   b.setAttribute('aria-pressed',String(o.selected));b.disabled=o.disabled
   list.append(b)
  }
  if(!list.childElementCount)list.append(node('p','No matching options'))
 }
 if(items.length>7){
  const filter=node('input')
  filter.type='search';filter.placeholder='Search options';filter.setAttribute('aria-label','Search options')
  filter.oninput=()=>render(filter.value.trim());d.append(filter)
 }
 render();d.append(list)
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
 const d=overlay(button.dataset.label)
 if(input.tagName==='SELECT')options(input,d)
 else calendar(input,d,marked)
 d.showModal()
}
export function validateForm(form){
 for(const input of form.elements){
  if(!input.willValidate||input.validity.valid)continue
  const target=input.hidden?input.nextElementSibling:input
  const label=input.closest('label')?.firstChild?.textContent?.trim()||input.name||'Field'
  const v=input.validity
  const message=v.valueMissing?'is required':v.rangeUnderflow?'must be at least '+input.min:v.rangeOverflow?'must be at most '+input.max:'needs a valid value'
  target.setAttribute('aria-invalid','true')
  target.scrollIntoView({block:'center'})
  throw Error(label+' '+message+'.')
 }
}
