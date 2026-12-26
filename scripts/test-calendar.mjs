import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import app from '../dist/server/index.js'

const origin='https://spendwise.example'
const records=new Map()
let sequence=0
const put=(key,value)=>{
 const stored={etag:String(++sequence),value}
 records.set(key,stored)
 return stored
}
const BUCKET={
 async get(key){
  const row=records.get(key)
  return row?{etag:row.etag,json:()=>JSON.parse(row.value)}:null
 },
 async put(key,value,{onlyIf}){
  const row=records.get(key)
  if(row?row.etag!==onlyIf.etagMatches:onlyIf.etagDoesNotMatch!=='*')return null
  return put(key,value)
 }
}
const task={id:'task-a',type:'task',name:'Focus block',date:'2026-12-28',time:'09:00',end:'10:00',note:'private note'}
const tasks=[task,{...task,id:'all-day',time:'',end:''},{...task,id:'unplanned',date:''},{...task,id:'bill',type:'bill'}]
const state={user:'owner',data:{rows:[['private transaction']],budgets:[['Other',123]],planner:{items:tasks}}}
const ledgerKey='spendwise/ledger.json'
put(ledgerKey,JSON.stringify(state))
const request=(path,{method='GET',user,body,token,requestOrigin=origin}={})=>{
 const headers={origin:requestOrigin,'content-type':'application/json'}
 if(user)headers['oai-authenticated-user-id']=user
 if(token)headers.authorization='Bearer '+token
 return app.fetch(new Request(origin+path,{method,headers,body:body?JSON.stringify(body):undefined}),{BUCKET})
}
assert.equal((await request('/calendar-settings')).status,401)
assert.equal((await request('/calendar-feed')).status,401)
assert.equal((await request('/calendar-settings',{method:'POST',user:'owner',requestOrigin:'https://other.example',body:{timeZone:'UTC'}})).status,403)
assert.equal((await request('/calendar-settings',{method:'POST',user:'owner',body:{timeZone:'Tomorrow'}})).status,400)
const create=async()=>await (await request('/calendar-settings',{method:'POST',user:'owner',body:{timeZone:'Asia/Singapore'}})).json()
const configuration=script=>JSON.parse(script.match(/const SPENDWISE_CALENDAR = (.*);/)[1])
const first=await create()
const firstKey=configuration(first.script).key
assert.ok(first.configured)
assert.equal(configuration(first.script).url,origin+'/calendar-feed')
assert.ok(!records.get('spendwise/calendar/owner.json').value.includes(firstKey))
const feedResponse=await request('/calendar-feed',{token:firstKey})
assert.equal(feedResponse.status,200)
assert.equal(feedResponse.headers.get('Cache-Control'),'private, no-store')
const feed=await feedResponse.json()
assert.deepEqual(feed,{version:1,timeZone:'Asia/Singapore',tasks:[{id:task.id,title:task.name,date:task.date,start:task.time,end:task.end}]})
assert.deepEqual(await (await request('/calendar-settings',{user:'another'})).json(),{configured:false,timeZone:null})
const next=await create()
const token=configuration(next.script).key
assert.equal((await request('/calendar-feed',{token:firstKey})).status,401)
assert.equal((await request('/calendar-settings',{method:'DELETE',user:'another'})).status,200)
assert.equal((await request('/calendar-feed',{token})).status,200)
assert.equal((await request('/calendar-settings',{method:'DELETE',user:'owner'})).status,200)
assert.equal((await request('/calendar-feed',{token})).status,401)

// Run the generated Apps Script against a dedicated in-memory Calendar API.
const source=readFileSync('scripts/SpendwiseCalendar.gs','utf8')
const events=new Map([['manual',{id:'manual',summary:'Personal appointment'}]])
const scriptProperties=new Map()
const triggers=[]
let remote=feed
let status=200
let creations=0,patches=0,removals=0
const calendar={getId:()=> 'dedicated-calendar'}
const context=vm.createContext({
 LockService:{getUserLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
 UrlFetchApp:{fetch:()=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify(remote)})},
 PropertiesService:{getUserProperties:()=>({
  getProperty:key=>scriptProperties.get(key),setProperty:(key,value)=>scriptProperties.set(key,value)
 })},
 CalendarApp:{
  getCalendarById:()=>calendar,
  createCalendar:(name,options)=>{assert.equal(name,'Spendwise Plan');assert.equal(options.timeZone,'Asia/Singapore');return calendar}
 },
 ScriptApp:{
  getProjectTriggers:()=>triggers,
  newTrigger:name=>({timeBased:()=>({everyMinutes:minutes=>({create:()=>{
   assert.equal(minutes,15);triggers.push({getHandlerFunction:()=>name})
  }})})})
 },
 Utilities:{
  parseDate:value=>new Date(value.replace(' ','T')+':00+08:00'),
  formatDate:date=>new Date(date.valueOf()+8*3600000).toISOString().slice(0,16).replace('T',' ')
 },
 Calendar:{Events:{
  list:(id,options)=>{
   assert.equal(id,'dedicated-calendar')
   assert.equal(options.privateExtendedProperty,'spendwiseSource=plan-v1')
   return {items:[...events.values()].filter(event=>event.extendedProperties)}
  },
  insert:(fields,id,options)=>{
   assert.equal(id,'dedicated-calendar')
   assert.equal(options.sendUpdates,'none')
   const eventId='sync-'+(++creations)
   events.set(eventId,{...fields,id:eventId})
  },
  patch:(fields,id,eventId)=>{patches++;events.set(eventId,{...fields,id:eventId})},
  remove:(id,eventId)=>{removals++;events.delete(eventId)}
 }}
})
vm.runInContext(source.replace('__SPENDWISE_CALENDAR_CONFIGURATION__',JSON.stringify({url:origin+'/calendar-feed',key:'test-only'})),context)
vm.runInContext('connectSpendwiseCalendar(); connectSpendwiseCalendar(); syncSpendwiseCalendar()',context)
assert.equal(triggers.length,1)
assert.equal(creations,1)
assert.equal(events.get('sync-1').start.dateTime,'2026-12-28T01:00:00.000Z')
assert.equal(patches,0)
remote={...feed,tasks:[{...feed.tasks[0],start:'10:00',end:null}]}
vm.runInContext('syncSpendwiseCalendar()',context)
assert.equal(patches,1)
assert.equal(events.get('sync-1').end.dateTime,'2026-12-28T02:30:00.000Z')
status=503
assert.throws(()=>vm.runInContext('syncSpendwiseCalendar()',context),/left in place/)
assert.equal(removals,0)
status=200
remote={...feed,tasks:[]}
vm.runInContext('syncSpendwiseCalendar()',context)
assert.equal(removals,1)
assert.deepEqual([...events.keys()],['manual'])
console.log('Calendar feed privacy, key rotation and revocation, event reconciliation, and outage handling passed.')
