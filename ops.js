import {check,cents,valid,totals} from './engine.js'

export const catalog={
 Supplier:['name','contact','notes'],
 Product:['sku','name','barcode','brand','variation','unit','pack','conversion','supplier','price','minimum'],
 Price:['sku','channel','price']
}
export const forms={}
export const kinds=()=>[...Object.keys(catalog),'CSV import',...Object.keys(forms)]
export const rows=(s,k)=>Object.values(s.records[k]||{})
export const options=(s,k)=>rows(s,k).map(r=>[r.key,r.name])
export const product=(s,sku)=>rows(s,'Product').find(p=>p.sku===sku)
export const price=(s,sku,channel)=>rows(s,'Price').find(p=>p.sku===sku&&p.channel===channel)?.price??product(s,sku)?.price
const integer=(v,min=1)=>{check(/^\d+$/.test(String(v))&&Number.isSafeInteger(+v)&&+v>=min,'Invalid quantity or conversion');return +v}
const idOK=x=>valid(x)&&!(x in Object.prototype)
const lookup=(s,k,id)=>{const r=rows(s,k).find(x=>x.key===id);check(r,'Choose an existing '+k);return r}
function saveRecord(s,k,d){
 check(idOK(d.key)&&catalog[k].every(f=>typeof d[f]==='string'&&d[f].length<=150),'Missing or oversized field')
 const old=s.records[k]?.[d.key]
 const rest=rows(s,k).filter(r=>r.key!==d.key)
 if(k!=='Price')check(valid(d.name),'Name required')
 if(k==='Supplier')check(!rest.some(r=>r.name.toLowerCase()===d.name.toLowerCase()),'Duplicate supplier')
 if(k==='Product'){
  check(valid(d.sku)&&valid(d.unit)&&(!old||old.sku===d.sku&&old.unit===d.unit),'SKU and base unit required and locked after creation')
  check(!rest.some(r=>r.sku.toLowerCase()===d.sku.toLowerCase()||d.barcode&&r.barcode===d.barcode),'Duplicate SKU or barcode')
  if(d.supplier)lookup(s,'Supplier',d.supplier)
  integer(d.conversion);integer(d.minimum,0)
 }
 if(k==='Price'){
  check(product(s,d.sku),'Unknown SKU');lookup(s,'Sales channel',d.channel)
  check(!rest.some(r=>r.sku===d.sku&&r.channel===d.channel),'Duplicate channel price')
 }
 if(k!=='Supplier'){check(valid(d.price),'Price required');cents(d.price)}
 s.records[k]={...s.records[k],[d.key]:d}
}
export function operate(s,e){
 const {kind:k,data:d}=e
 const next={...s,records:{...s.records},entries:[...s.entries]}
 if(k==='CSV import'){
  check(Object.hasOwn(catalog,d.table)&&Array.isArray(d.rows)&&d.rows.length>0&&d.rows.length<=500,'Import 1–500 rows')
  d.rows.forEach((r,i)=>{
   try{check(!next.records[d.table]?.[r.key],'Existing row');saveRecord(next,d.table,r)}
   catch(err){throw Error('Row '+(i+2)+' · '+err.message)}
  })
 }else if(Object.hasOwn(catalog,k))saveRecord(next,k,d)
 else transact(next,e)
 Object.assign(s,next)
}
export function encodeCSV(s,k){
 const keys=catalog[k]
 const escape=x=>'"'+String(x??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
 return '\ufeff'+[keys.join(','),...rows(s,k).map(r=>keys.map(f=>escape(['supplier','channel'].includes(f)&&r[f]?lookup(s,f==='supplier'?'Supplier':'Sales channel',r[f]).name:r[f])).join(','))].join('\r\n')+'\r\n'
}
export function parseCSV(s,k,input){
 const table=[],keys=catalog[k]
 let row=[],value='',quoted=false
 const src=input.replace(/^\ufeff/,'')+'\n'
 for(let i=0;i<src.length;i++){
  const c=src[i]
  if(c==='"'){
   if(quoted&&src[i+1]==='"'){value+='"';i++}else quoted=!quoted
  }else if(!quoted&&(c===','||c==='\n')){
   row.push(value.trim());value=''
   if(c==='\n'){if(row.some(Boolean))table.push(row);row=[]}
  }else value+=c
 }
 check(!quoted&&JSON.stringify(table.shift())===JSON.stringify(keys),'Use the exact template columns')
 const data={table:k,name:k+' · '+table.length+' rows',rows:table.map((values,i)=>{
  check(values.length===keys.length,'Wrong column count at row '+(i+2))
  const r={key:crypto.randomUUID()}
  keys.forEach((f,j)=>{
   r[f]=values[j].replace(/^'(?=[=+@\-])/,'')
   if(['supplier','channel'].includes(f)&&r[f]){
    const matches=rows(s,f==='supplier'?'Supplier':'Sales channel').filter(x=>x.name===r[f])
    check(matches.length===1,'Row '+(i+2)+' · unknown or ambiguous '+f);r[f]=matches[0].key
   }
  });return r
 })}
 operate({...s},{kind:'CSV import',data})
 return data
}
