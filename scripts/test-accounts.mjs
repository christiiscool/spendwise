import app from '../dist/server/index.js'
import assert from 'node:assert/strict'
const records=new Map()
let seq=0
const BUCKET={get:async k=>records.get(k),async put(k,value,{onlyIf}){
 const old=records.get(k)
 if(old?old.etag!==onlyIf.etagMatches:!onlyIf.etagDoesNotMatch)return null
 const obj={etag:String(++seq),json:async()=>JSON.parse(value)}
 records.set(k,obj)
 return obj
}}
await BUCKET.put('spendwise/ledger.json',JSON.stringify({owner:'owner@test',data:{rows:[['original']],budgets:[]}}),{onlyIf:{etagDoesNotMatch:'*'}})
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
assert.equal((await request('/initialize')).status,404)
console.log('Welcome, private ledgers, new account saves and owner access passed')
