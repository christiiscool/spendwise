import app from '../dist/server/index.js'
import assert from 'node:assert/strict'
const records=new Map()
let seq=0
const BUCKET={get:async k=>records.get(k),async put(k,value,{onlyIf}){
 const old=records.get(k)
 if(old?old.etag!==onlyIf.etagMatches:!onlyIf.etagDoesNotMatch)return null
 const obj={etag:String(++seq),json:async()=>JSON.parse(value)}
 records.set(k,obj);return obj
}}
const request=(path,user='',body,origin='https://example.test')=>app.fetch(new Request('https://example.test'+path,{method:body?'PUT':'GET',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify(body)}),{BUCKET})
assert.equal((await request('/habits')).status,401)
const initial=await (await request('/habits','a')).json()
assert.equal(initial.data.habits.length,6)
assert.deepEqual(initial.data.checks,{})
const ledger=await (await request('/ledger','a')).json()
ledger.data.rows.push(['untouched'])
assert.equal((await request('/ledger','a',ledger)).status,200)
initial.data.checks.math=['2026-12-20']
initial.data.habits.push({id:'custom',name:'Learn Japanese',target:3,archived:false})
assert.equal((await request('/habits','a',initial,'https://other.test')).status,403)
assert.equal((await request('/habits','a',initial)).status,200)
assert.equal((await request('/habits','a',initial)).status,409)
const updated=await (await request('/habits','a')).json()
assert.deepEqual(updated.data.checks.math,['2026-12-20'])
assert.equal(updated.data.habits.at(-1).name,'Learn Japanese')
assert.deepEqual((await (await request('/habits','b')).json()).data.checks,{})
assert.deepEqual((await (await request('/ledger','a')).json()).data.rows,[['untouched']])
updated.data.habits.at(-1).archived=true
assert.equal((await request('/habits','a',updated)).status,200)
const invalid=await (await request('/habits','a')).json()
assert.equal(invalid.data.habits.at(-1).archived,true)
invalid.data.checks.math.push('2026-02-31')
assert.equal((await request('/habits','a',invalid)).status,400)
console.log('Habits: private per-account data, persistence, custom habits, archive, conflict protection, date validation and ledger isolation passed')
