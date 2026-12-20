// Illustrative internal codes, exclusively for new sample books.
export const chart={
 Asset:{
  1010:'Store cash',1015:'Petty cash',1020:'Business bank',1030:'E-wallet',
  1100:'Merchandise inventory',1110:'Goods in transit',1120:'Inventory allowance',
  1200:'Marketplace receivable',1210:'Trade receivables',1220:'Supplier advances',
  1230:'Staff and owner advances',1250:'Withholding tax credits',1260:'Input VAT',
  1300:'Prepaid rent',1310:'Security deposits',1400:'Store equipment',
  1410:'Furniture and fixtures',1490:'Accumulated depreciation'
 },
 Liability:{
  2010:'Supplier payables',2020:'Accrued expenses',2030:'Reimbursements payable',
  2040:'Customer deposits',2050:'Refunds payable',2060:'Distributions payable',
  2100:'Withholding tax payable',2110:'Output VAT',2120:'Taxes payable',
  2200:'Loans from contributors',2210:'Bank loans'
 },
 Equity:{3010:'Capital',3020:'Additional capital',3030:'Drawings',3040:'Retained earnings',3050:'Profit distributions',3060:'Business reserves'},
 Revenue:{4010:'Merchandise sales',4020:'Online sales',4030:'Delivery income',4040:'Sales returns and allowances',4050:'Sales discounts',4090:'Other income'},
 'Cost of sales':{5010:'Cost of goods sold – store',5020:'Cost of goods sold – online',5030:'Inventory shortages',5040:'Damaged and obsolete stock'},
 Expense:{
  6010:'Delivery',6020:'Printing',6030:'Platform fees',6040:'Packaging',
  6050:'Store rent',6060:'Electricity and water',6070:'Internet and phone',
  6080:'Advertising',6090:'Office supplies',6100:'Transportation',6110:'Meetings',
  6120:'Bank and payment fees',6130:'Repairs and maintenance',6140:'Permits and licenses',
  6150:'Professional fees',6160:'Depreciation',6170:'Interest expense',6180:'Cash over and short',
  6190:'Miscellaneous expenses'
 }
}
const keys={1010:'cash',1020:'bank',1100:'inventory',1200:'ar',1250:'tax',2010:'ap',
 3010:'capital',4010:'income',5010:'cost',6010:'delivery',6020:'print',6030:'fees'}
export const sampleAccounts=Object.entries(chart).flatMap(([type,names])=>
 Object.entries(names).map(([code,name])=>({key:keys[code]||'gl'+code,code,name,type})))
