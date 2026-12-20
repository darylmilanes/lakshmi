// Keep positions stable across sessions. The open section follows the active screen.
const sections=[
 ['Transactions','Bag',['Sales','Marketplace','Spending','Treasury','Drafts']],
 ['Stock','Stock',['Products','Inventory']],
 ['Accounting','Ledger',['Journal','Ledger','Reconciliation','Closing','Distributions']],
 ['Analysis','Chart',['Home','Reports','Planning','Insights']],
 ['Oversight','Approvals',['Approvals','Policies','Audit']],
 ['Workspace','Team',['Team','Configuration','Automation','Data']]
]
const aliases={
 Home:'dashboard summary',Spending:'expenses receipts purchases installments suppliers reimbursements advances',
 Treasury:'bank deposits withdrawals capital funds transfers',Inventory:'counts transfers allocations',
 Products:'catalog sku price csv suppliers',Marketplace:'orders refunds settlements withholding payouts',
 Reports:'financial statements trial balance income cash flow pdf',Planning:'budget margins targets reserves',
 Insights:'roi profitability break even',Closing:'period lock reopen',Reconciliation:'cash count bank',
 Automation:'recurring reminders alerts',Team:'users administrators',Configuration:'settings contributors channels roles',
 Distributions:'profit sharing reinvestment',Data:'backup history export restore',Audit:'history activity'
}
export const pageLabel=page=>page==='Home'?'Dashboard':page
export function navigation({page,recovery=false,standalone=false,sandbox=false,sample=false,query=''}){
 const words=query.trim().toLowerCase().split(/\s+/)
 const searching=Boolean(query.trim())
 const groups=sections.map(([name,icon,pages])=>{
  const items=pages.filter(key=>{
   if(recovery&&key==='Drafts')return false
   const text=[name,pageLabel(key),aliases[key]||''].join(' ').toLowerCase()
   return words.every(w=>text.includes(w))
  })
  return {name,icon,items,open:searching||items.includes(page)}
 }).filter(group=>group.items.length)
 return {groups,searching,showInstall:!standalone,switchLabel:sandbox&&!recovery?(sample?'My local books':'Sample books'):'',exit:recovery?'Exit recovery':sandbox?'Exit Sandbox':'Sign out'}
}
