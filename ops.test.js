import {operate,stock,parseCSV,encodeCSV,balance,price} from './ops.js'
import {totals} from './engine.js'
import test from 'node:test'
import assert from 'node:assert/strict'
const s={entries:[],admins:{a:'Alice'},records:{}}
for(const [k,ids] of Object.entries({'Sales channel':['store','online'],'Financial account':['bank','cash'],Contributor:['person']})){
 s.records[k]=Object.fromEntries(ids.map(key=>[key,{key,name:key}]))
}
s.records.Account={}
for(const [key,type] of Object.entries({b:'Asset',c:'Asset',inv:'Asset',ar:'Asset',tax:'Asset',adv:'Asset',capital:'Equity',ap:'Liability',expense:'Expense',income:'Revenue',cost:'Cost of sales'}))s.records.Account[key]={key,type,code:key}
let seq=0
function run(kind,fields){
 const id='r'+(++seq)
 operate(s,{id,seq,kind,data:{name:id,date:'2027-01-01',...fields}})
 return id
}
const item={sku:'001',channel:'store',measure:'Pack',quantity:'2',inventory:'inv'}
test('catalog CSV round trip and atomic duplicate rejection',()=>{
 const data=parseCSV(s,'Supplier','name,contact,notes\r\n"Smith, Inc",,\r\n')
 run('CSV import',data)
 const csv='sku,name,barcode,brand,variation,unit,pack,conversion,supplier,price,minimum\n001,Pen,987,,blue,pc,box,10,"Smith, Inc",5,3'
 run('CSV import',parseCSV(s,'Product',csv))
 assert(encodeCSV(s,'Product').includes('"Smith, Inc"'))
 assert.throws(()=>parseCSV(s,'Product',csv))
 run('Price',{key:'special',sku:'001',channel:'online',price:'6'})
 assert.equal(price(s,'001','online'),'6')
})
test('allocate, transfer and count at moving cost',()=>{
 run('Stock receipt',{...item,amount:'40',offset:'capital'})
 run('Transfer stock',{...item,quantity:'1',destination:'online'})
 assert.equal(stock(s,'001','online').value,2000)
 assert.throws(()=>run('Transfer stock',{...item,destination:'online'}))
 run('Physical count',{...item,expected:'10',valuation:'2000',quantity:'9',offset:'expense'})
 assert.equal(balance(s,'inv'),3800)
})
test('funds, capital and withdrawal',()=>{
 run('Link account',{financial:'bank',asset:'b'})
 run('Link account',{financial:'cash',asset:'c'})
 run('Opening balance',{financial:'bank',amount:'100',equity:'capital'})
 run('Contribution',{financial:'bank',amount:'50',equity:'capital',contributor:'person'})
 run('Fund transfer',{financial:'bank',toFund:'cash',amount:'20'})
 run('Withdrawal',{financial:'cash',offset:'expense',amount:'5',beneficiary:'none'})
 assert.equal(balance(s,'b'),13000);assert.equal(balance(s,'c'),1500)
})
test('partial installments, claims and advance liquidation',()=>{
 const financial='bank',beneficiary='a',expense='expense',payable='ap'
 const bill=run('Credit purchase',{...item,supplier:Object.keys(s.records.Supplier)[0],amount:'40',payable,due:'2027-01-15'})
 run('Installment',{financial,bill,amount:'15'})
 assert.throws(()=>run('Installment',{financial,bill,amount:'26'}))
 const claim=run('Reimbursement claim',{expense,beneficiary,payable,amount:'10'})
 run('Reimburse',{financial,beneficiary,claim,amount:'10'})
 assert.equal(balance(s,'ap'),-2500)
 const advanceId=run('Cash advance',{financial,beneficiary,advance:'adv',amount:'8'})
 run('Liquidate advance',{expense,advanceId,beneficiary,amount:'6'})
 run('Return advance',{financial,advanceId,beneficiary,amount:'2'})
 assert.equal(balance(s,'adv'),0)
})
import {quote} from './ops.js'
test('channel pricing, COGS and atomic rejection on shortage',()=>{
 const data={financial:'bank',revenue:'income',cogs:'cost',channel:'store',orders:'2'}
 const q=qty=>quote(s,{...data,items:qty.map(quantity=>({sku:'001',quantity}))})
 assert.throws(()=>run('Consolidated sale',{...data,...q([1,50])}))
 assert.equal(stock(s,'001','store').quantity,29)
 run('Consolidated sale',{...data,...q([1,2])})
 assert.equal(balance(s,'cost'),600)
 assert.equal(balance(s,'income'),-1500)
})
import {outstanding} from './ops.js'
test('online order, tax, partial payout, return at original cost and reconciliation',()=>{
 const data={channel:'online',receivable:'ar',revenue:'income',cogs:'cost',orders:'1'}
 const order=run('Online order',{...data,...quote(s,{...data,items:[{sku:'001',quantity:3}]})})
 assert.equal(outstanding(s.orders[order]),1800)
 run('Withholding',{order,amount:'1',tax:'tax'})
 run('Payout',{order,financial:'bank',amount:'10'})
 run('Refund',{order,sku:'001',quantity:'1',restock:'Yes',amount:'6'})
 assert.equal(stock(s,'001','online').quantity,8)
 assert.equal(stock(s,'001','online').value,1600)
 assert.equal(outstanding(s.orders[order]),100)
 assert.throws(()=>run('Payout',{order,financial:'bank',amount:'2'}))
 run('Payout',{order,financial:'bank',amount:'1'})
 assert.equal(outstanding(s.orders[order]),0)
 assert.equal(balance(s,'ar'),0)
 for(const j of s.entries)assert(totals(s,j)>0)
})
import {insights,measures} from './planning.js'
test('approved targets, channel contribution and returned units',()=>{
 run('Sales target',{amount:'50',frequency:'Monthly'})
 run('Expense budget',{expense:'expense',amount:'10',frequency:'Quarterly'})
 run('Cash reserve',{amount:'100',frequency:'Annual'})
 run('Minimum gross margin',{amount:'60',frequency:'Monthly'})
 const targets=measures(s,'2027-01-31')
 assert.equal(targets[0].actual,2700)
 assert.equal(targets[0].gap,-2300)
 assert.equal(targets[1].gap,-1300)
 assert.equal(measures(s,'2028-01-01').length,0)
 const r=insights(s,'2027-01-01','2027-01-31')
 assert.equal(r.products.get('001').units,5)
 assert.equal(r.channels.get('online').sales,1200)
 assert.equal(r.channels.get('online').cost,400)
 assert.equal(r.investment,5000)
 assert.equal(r.roi,-12)
 assert.equal(r.breakEven,3653)
})
test('CSV reordered headers, merge approval and changed-row checks',()=>{
 const d=parseCSV(s,'Price','price;sku;channel\n8;001;online','Merge')
 assert.equal(Object.keys(d.previous).length,1)
 run('CSV import',d)
 assert.equal(price(s,'001','online'),'8')
 assert.throws(()=>run('CSV import',d))
})
