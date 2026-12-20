export function csv(table){
 return '\ufeff'+table.map(r=>r.map(v=>typeof v==='number'?(v/100).toFixed(2):'"'+String(v).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
}
// Embed one JPEG per A4 page so the browser can render Unicode business names offline.
export function pdf(title,subtitle,table){
 const canvas=document.createElement('canvas')
 canvas.width=1240;canvas.height=1754
 const ctx=canvas.getContext('2d'), pages=[]
 function start(){
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,1754)
  ctx.fillStyle='#155c42';ctx.font='bold 40px sans-serif';ctx.textAlign='left'
  ctx.fillText(title,68,95,1100)
  ctx.font='24px sans-serif';ctx.fillText(subtitle,68,148,1100)
  ctx.fillText(String(pages.length+1),68,1690)
 }
 const lines=table.slice(1)
 do{
  start()
  const rows=[table[0],...lines.splice(0,32)]
  rows.forEach((r,i)=>{
   const y=220+i*44
   ctx.fillStyle=i?'#203e32':'#155c42'
   ctx.font=(i?'':'bold ')+'24px sans-serif'
   r.forEach((v,j)=>{
    ctx.textAlign=j?'right':'left'
    const span=224
    ctx.fillText(String(v),j?1172-(r.length-1-j)*span:68,y,j?span-10:1080-(r.length-1)*span)
   })
  })
  pages.push(atob(canvas.toDataURL('image/jpeg',0.92).split(',')[1]))
 }while(lines.length)
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']
 pages.forEach((img,i)=>{
  const n=3+i*3,draw='q 595 0 0 842 0 0 cm /Img Do Q'
  objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Img '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>',
  '<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n'+img+'\nendstream',
  '<< /Length '+draw.length+' >>\nstream\n'+draw+'\nendstream')
 })
 let file='%PDF-1.4\n',xref='xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'
 objs.forEach((obj,i)=>{xref+=String(file.length).padStart(10,'0')+' 00000 n \n';file+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'})
 file+=xref+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+file.length+'\n%%EOF'
 return Uint8Array.from(file,c=>c.charCodeAt(0))
}
