import app from '../dist/server/index.js'
import assert from 'node:assert/strict'
const records=new Map()
let seq=0
// Real object reads are streams: each get returns a new body that can be consumed only once.
const BUCKET={get:async k=>{
 const stored=records.get(k)
 if(!stored)return null
 const body=new Response(stored.value)
 return {etag:stored.etag,json:()=>body.json()}
},async put(k,value,{onlyIf}){
 const old=records.get(k)
 if(old?old.etag!==onlyIf.etagMatches:!onlyIf.etagDoesNotMatch)return null
 const obj={etag:String(++seq),value}
 records.set(k,obj)
 return obj
}}
await BUCKET.put('spendwise/ledger.json',JSON.stringify({owner:'owner@test',data:{rows:[['original']],budgets:[['Groceries','420.50'],['Transport',180],['Other','']]}}),{onlyIf:{etagDoesNotMatch:'*'}})
const request=(path,user='',body)=>app.fetch(new Request('https://example.test'+path,{method:body?'PUT':'GET',headers:{origin:'https://example.test','content-type':'application/json','oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@test'},body:JSON.stringify(body)}),{BUCKET})
assert.match(await (await request('/')).text(),/Continue with ChatGPT/)
assert.equal((await request('/ledger')).status,401)
const read=async user=>(await request('/ledger',user)).json()
assert.deepEqual((await read('owner')).data.rows,[['original']])
const fresh=await read('newuser')
assert.deepEqual(fresh.data.rows,[])
fresh.data.rows.push(['new entry'])
assert.equal((await request('/ledger','newuser',fresh)).status,200)
assert.deepEqual((await read('newuser')).data.rows,[['new entry']])
assert.deepEqual((await read('owner')).data.rows,[['original']])
assert.deepEqual((await read('another')).data.rows,[])
// A legacy owner can also save with its original etag, without moving the ledger.
const existing=await read('owner')
assert.deepEqual(existing.data.budgets,[['Groceries','420.50'],['Transport',180],['Other','']])
assert.equal((await request('/ledger','owner',{...existing,data:{...existing.data,rows:[]}})).status,400)
const changed={...existing,data:{...existing.data,rows:[...existing.data.rows,['owner entry']],planner:{items:[{id:'plan',type:'task',name:'Review budget'}]}}}
assert.equal((await request('/ledger','owner',changed)).status,200)
assert.deepEqual((await read('owner')).data.rows,[['original'],['owner entry']])
assert.deepEqual((await read('owner')).data.budgets,existing.data.budgets)
assert.equal((await request('/ledger','owner',changed)).status,409)
assert.equal(records.has('spendwise/accounts/owner.json'),false)
assert.deepEqual((await read('another')).data.rows,[])
const plannerAccount=await read('planner-user')
plannerAccount.data.planner={items:[{id:'trip',type:'trip',name:'Holiday',date:'2026-12-31'}]}
assert.equal((await request('/ledger','planner-user',plannerAccount)).status,200)
const legacyClient=await read('planner-user')
delete legacyClient.data.planner
assert.equal((await request('/ledger','planner-user',legacyClient)).status,200)
const plannerReload=await read('planner-user')
assert.deepEqual(plannerReload.data.planner,plannerAccount.data.planner)
assert.equal((await read('another')).data.planner,undefined)
plannerReload.data.planner.items.push({id:'orphan',type:'tripcost',name:'Expense',parent:'missing'})
assert.equal((await request('/ledger','planner-user',plannerReload)).status,400)
const appShell=await request('/app')
assert.equal(appShell.status,200)
assert.match(await appShell.text(),/Install &amp; offline/)
const offlineScript=await request('/offline.js')
assert.equal(offlineScript.status,200)
assert.match(await offlineScript.text(),/spendwise-shell-[a-f0-9]{16}/)
for(const path of ['/ledger','/habits','/calendar-settings']){
 const otherAccount=await app.fetch(new Request('https://example.test'+path,{headers:{
  'oai-authenticated-user-id':'another','x-spendwise-account':'owner'
 }}),{BUCKET})
 assert.equal(otherAccount.status,403)
}
assert.equal((await request('/initialize')).status,404)
console.log('Welcome, private ledgers, new account saves and owner access passed')
