import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const url='https://example.test/sheet-sync'
function row(id,merchant){
 const r=Array(18).fill('')
 Object.assign(r,{0:'2026-12-01',2:merchant,3:'-4.00',4:'Expense',5:'Food',8:'OK',12:'Food',15:id})
 return r
}
const old=row('one','original'), manual=row('manual-two','manual'), added=row('three','new')
let state={data:{rows:[old,manual],classifications:{one:{cat:'Travel',review:true}},library:[{name:'keep'}]}}
let rev=1
const env={SHEET_SYNC_KEY:'test',BUCKET:{
 get:async()=>({etag:String(rev),json:async()=>structuredClone(state)}),
 put:async(k,v,o)=>{assert.equal(o.onlyIf.etagMatches,String(rev));state=JSON.parse(v);return {etag:String(++rev)}}
}}
async function sync(rows,secret='test'){
 return worker.fetch(new Request(url,{method:'POST',headers:{Authorization:'Bearer '+secret},body:JSON.stringify({rows})}),env)
}
assert.equal((await sync([old],'wrong')).status,403)
const edited=[...old];edited[2]='updated'
const first=await (await sync([edited,added])).json()
assert.deepEqual(first.append,[manual])
assert.deepEqual(first.patches.map(p=>p.value),['Travel','Review'])
assert.equal(state.data.rows.length,3)
assert.equal(state.data.rows[0][2],'updated')
const applied=[...edited];applied[5]=applied[12]='Travel';applied[8]='Review'
const second=await (await sync([applied,added,manual])).json()
assert.deepEqual(second,{append:[],patches:[]})
assert.equal(state.data.library[0].name,'keep')
const stable=rev;await sync([applied,added,manual]);assert.equal(rev,stable)
console.log('Two-way import, manual append, classification updates and retry checks passed')
