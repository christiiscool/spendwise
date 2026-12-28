const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const reply=(data,status=200)=>Response.json(data,{status,headers})
// Each authenticated account has its own habit document, separate from its ledger.
const starterHabits=()=>({habits:[
  {id:'math',name:'Mathematics practice',target:4,archived:false},
  {id:'fund',name:'Fund research / process',target:4,archived:false},
  {id:'dj',name:'DJ practice or edit',target:2,archived:false},
  {id:'read',name:'Read 20 minutes',target:7,archived:false},
  {id:'journal',name:'Journal 5 minutes',target:7,archived:false},
  {id:'movement',name:'Exercise or intentional movement',target:4,archived:false}
],checks:{}})
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
function validHabits(data){
 if(!Array.isArray(data?.habits)||data.habits.length>50||!data.checks||typeof data.checks!=='object'||Array.isArray(data.checks))return false
 const ids=new Set()
 for(const h of data.habits){
   if(!h||typeof h.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(h.id)||ids.has(h.id)||typeof h.name!=='string'||!h.name.trim()||h.name.length>80||!Number.isInteger(h.target)||h.target<1||h.target>7||typeof h.archived!=='boolean')return false
   ids.add(h.id)
 }
 return Object.entries(data.checks).every(([id,days])=>ids.has(id)&&Array.isArray(days)&&days.length<=5000&&days.every(validDay)&&new Set(days).size===days.length)
}
async function habits(req,url,bucket,user){
 if(!user)return reply({error:'Sign in required'},401)
 const key='spendwise/habits/'+encodeURIComponent(user)+'.json'
 const obj=await bucket.get(key)
 const revision=obj?.etag??'new'
 if(req.method==='GET')return reply({version:revision,data:obj?await obj.json():starterHabits()})
 if(req.method!=='PUT'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply({},403)
 let body;try{body=await req.json()}catch{return reply({},400)}
 if(!body||body.version!==revision)return reply({},409)
 if(!validHabits(body.data))return reply({},400)
 const {habits,checks}=body.data
 const saved=await bucket.put(key,JSON.stringify({habits:habits.map(({id,name,target,archived})=>({id,name,target,archived})),checks}),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'}})
 return saved?reply({version:saved.etag}):reply({},409)
}
// One-time Library additions requested for the imported personal workspace.
const starterPicks = [
 {kind:'Book', name:'Atomic Habits — James Clear', url:'https://jamesclear.com/atomic-habits'},
 {kind:'Book', name:'The Psychology of Money — Morgan Housel', url:'https://www.harriman-house.com/psychologyofmoney'},
 {kind:'Video', name:'Inside the Mind of a Master Procrastinator — Tim Urban', url:'https://www.ted.com/talks/tim_urban_inside_the_mind_of_a_master_procrastinator'},
 {kind:'Article', name:'The 1 Percent Rule — James Clear', url:'https://jamesclear.com/the-1-percent-rule'}
]
function addStarterPicks(data){
 const library=data.library??[]
 const fresh=starterPicks.filter(pick=>!library.some(item=>item.url===pick.url||item.name===pick.name))
 return {...data,library:[...library,...fresh.map(pick=>({...pick,id:'starter-'+pick.url,status:'To do'}))]}
}
async function syncSheet(req, env){
 if(req.method!=='POST'||!env.SHEET_SYNC_KEY||req.headers.get('authorization')!=='Bearer '+env.SHEET_SYNC_KEY)return reply({},403)
 const incoming=(await req.json()).rows
 if(!Array.isArray(incoming)||!incoming.length||incoming.some(r=>!Array.isArray(r)||!r[15]||!/^\d{4}-\d{2}-\d{2}$/.test(r[0])))return reply({},400)
 const seen=new Set(incoming.map(r=>r[15]))
 if(seen.size!==incoming.length)return reply({},400)
 const key='spendwise/ledger.json', obj=await env.BUCKET.get(key)
 if(!obj)return reply({},503)
 const state=await obj.json(), data=state.data
 const prior=new Map(data.rows.map(r=>[r[15],r]))
 const patches=[], append=[]
 const before=JSON.stringify(data)
 for(const row of incoming){
   const id=row[15], old=prior.get(id), edit=data.classifications?.[id]
   if(!edit||!old)continue
   for(const [field,col] of [['cat',6],['review',9]]){
     if(edit[field]===undefined)continue
     const value=field==='cat'?edit.cat:edit.review?'Review':'OK'
     if(row[col-1]!==old[col-1] || row[col-1]===value || (field==='cat' && row[12]!==old[12])){
       delete edit[field]
     }else if(field==='review'||(row[13]||row[4])==='Expense'){
       patches.push({id,col,before:row[col-1],value})
     }
   }
 }
 const extra=data.rows.filter(r=>!seen.has(r[15]))
 for(const row of extra)if(String(row[15]).startsWith('manual-') && !state.sheetSeenManual?.includes(row[15]))append.push(row)
 const knownManual=[...new Set([...(state.sheetSeenManual||[]),...incoming.filter(r=>r[15].startsWith('manual-')).map(r=>r[15])])]
 const changedManual=knownManual.length!==(state.sheetSeenManual||[]).length
 data.rows=[...incoming,...extra]
 if(before!==JSON.stringify(data)||changedManual){
   const saved=await env.BUCKET.put(key,JSON.stringify({...state,data,sheetSeenManual:knownManual}),{onlyIf:{etagMatches:obj.etag}})
   if(!saved)return reply({},409)
 }
 return reply({append,patches})
}

function validPlanner(planner){
 if(!Array.isArray(planner?.items)||planner.items.length>1500||JSON.stringify(planner).length>3000000)return false
 const ids=new Set()
 for(const item of planner.items){
   if(!item||typeof item.name!=='string'||!item.name.trim()||item.name.length>120||
      typeof item.type!=='string'||!/^[a-z]{1,30}$/.test(item.type)||
      typeof item.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(item.id)||ids.has(item.id))return false
   if(item.image!==undefined&&(typeof item.image!=='string'||item.image.length>120000||
      !/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(item.image)))return false
   for(const key of ['date','until'])if(item[key]!==undefined&&item[key]!==''&&!validDay(item[key]))return false
   if(item.logs!==undefined&&(!Array.isArray(item.logs)||!item.logs.every(validDay)))return false
   ids.add(item.id)
 }
 return planner.items.every(item=>item.parent===undefined||ids.has(item.parent))
}
const calendarConnectionKey=user=>'spendwise/calendar/'+encodeURIComponent(user)+'.json'
const syncTime=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
const tokenDigest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('')
function calendarTasks(state){
 return (state?.data?.planner?.items||[]).flatMap(item=>{
  if(item.type!=='task'||!validDay(item.date)||!syncTime(item.time))return []
  return [{id:item.id,title:item.name,date:item.date,start:item.time,end:syncTime(item.end)&&item.end>item.time?item.end:null}]
 })
}
async function calendarFeed(req,bucket){
 if(req.method!=='GET')return reply({},405)
 const match=/^Bearer ([a-f0-9]{64})\.([^\s]{1,512})$/.exec(req.headers.get('authorization')||'')
 if(!match)return reply({},401)
 let user
 try{user=decodeURIComponent(match[2])}catch{return reply({},401)}
 const object=await bucket.get(calendarConnectionKey(user))
 const connection=object?await object.json():null
 if(!connection?.digest||connection.digest!==await tokenDigest(match[1]))return reply({},401)
 const data=await bucket.get(connection.ledger)
 if(!data)return reply({},503)
 const state=await data.json()
 if(state.user!==user&&(state.user||!connection.owner||connection.owner!==state.owner))return reply({},403)
 return reply({version:1,timeZone:connection.timeZone,tasks:calendarTasks(state)})
}
async function calendarSettings(req,url,bucket,user,ledger,state){
 const key=calendarConnectionKey(user)
 const current=await bucket.get(key)
 if(req.method==='GET'){
  const connection=current?await current.json():null
  return reply({configured:Boolean(connection?.digest),timeZone:connection?.timeZone||null})
 }
 if(req.headers.get('origin')!==url.origin)return reply({},403)
 const onlyIf=current?{etagMatches:current.etag}:{etagDoesNotMatch:'*'}
 if(req.method==='DELETE'){
  if(!current)return reply({configured:false})
  // Write a revocation marker with an etag check so concurrent rotations remain atomic.
  const saved=await bucket.put(key,JSON.stringify({revoked:true}),{onlyIf})
  return saved?reply({configured:false}):reply({},409)
 }
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')return reply({},400)
 let timeZone
 try{
  const input=await req.json()
  if(typeof input?.timeZone!=='string'||input.timeZone.length>80)return reply({},400)
  timeZone=new Intl.DateTimeFormat('en',{timeZone:input.timeZone}).resolvedOptions().timeZone
 }catch{return reply({},400)}
 const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
 const connection={digest:await tokenDigest(secret),ledger,owner:state.owner||null,timeZone}
 const saved=await bucket.put(key,JSON.stringify(connection),{onlyIf})
 if(!saved)return reply({},409)
 const script=calendarScript.replace('__SPENDWISE_CALENDAR_CONFIGURATION__',()=>JSON.stringify({
  url:new URL('/calendar-feed',url).href,key:secret+'.'+encodeURIComponent(user)
 }))
 return reply({configured:true,timeZone,script})
}

async function meadowState(req,url,bucket,user){
 if(!user)return reply({error:'Sign in required'},401)
 const key='spendwise/meadow/'+encodeURIComponent(user)+'.json'
 const obj=await bucket.get(key)
 const version=obj?.etag??'new'
 if(req.method==='GET')return reply({user,version,data:obj?await obj.json():null})
 if(req.method!=='PUT'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply({},403)
 let body
 try{
  const source=await req.text()
  if(new TextEncoder().encode(source).length>3000000)return reply({error:'Meadow data is too large'},413)
  body=JSON.parse(source)
 }catch{return reply({},400)}
 if(body?.version!==version)return reply({},409)
 const data=body.data
 if(data?.v!==1||!data.days||typeof data.days!=='object'||Array.isArray(data.days))return reply({},400)
 const saved=await bucket.put(key,JSON.stringify(data),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'}})
 return saved?reply({version:saved.etag}):reply({},409)
}
async function meadowPhoto(req,url,bucket,user){
 if(!user)return reply({error:'Sign in required'},401)
 const id=url.pathname.slice('/meadow-photo/'.length)
 if(!/^p[a-z0-9]{1,79}$/.test(id))return reply({},404)
 const key='spendwise/meadow-photos/'+encodeURIComponent(user)+'/'+id
 if(req.method==='GET'){
   const obj=await bucket.get(key)
   return obj?reply(await obj.json()):reply({},404)
 }
 if(req.method!=='PUT'||req.headers.get('origin')!==url.origin||!/^text\/plain(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({},403)
 const photo=await req.text()
 if(photo.length>800000)return reply({},413)
 if(!/^data:image\/jpeg;base64,(?:[A-Za-z0-9+/]+={0,2})$/.test(photo))return reply({},400)
 // Photo IDs are immutable. Repeating an upload after reconnect is safe.
 await bucket.put(key,JSON.stringify({photo}),{onlyIf:{etagDoesNotMatch:'*'}})
 return reply({saved:true})
}
const htmlHeaders={...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; worker-src 'self'; style-src 'unsafe-inline'; font-src data:; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'"}

export default {async fetch(req,env){
 const url=new URL(req.url)
 const user=req.headers.get('oai-authenticated-user-id')
 const email=req.headers.get('oai-authenticated-user-email')?.toLowerCase()
 const bucket=env.BUCKET
 if(url.pathname==='/manifest.webmanifest')return Response.json(manifest,{headers:{'Content-Type':'application/manifest+json'}})
 if(Object.hasOwn(icons,url.pathname))return new Response(Uint8Array.from(atob(icons[url.pathname]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png'}})
 if(url.pathname==='/offline.js')return new Response(offlineScript,{headers:{...headers,'Content-Type':'text/javascript; charset=utf-8'}})
 if(user&&(['/ledger','/habits','/calendar-settings','/meadow-state'].includes(url.pathname)||url.pathname.startsWith('/meadow-photo/'))){
   const expected=req.headers.get('x-spendwise-account')
   if(expected&&expected!==encodeURIComponent(user))return reply({error:'Account changed'},403)
 }
 if(url.pathname==='/'||url.pathname==='/app')return new Response(user||url.pathname==='/app'?meadowHtml:welcome,{headers:htmlHeaders})
 if(['/workbench','/spendwise/money','/spendwise/plan'].includes(url.pathname))return new Response(html,{headers:htmlHeaders})
 if(url.pathname==='/meadow-state')return meadowState(req,url,bucket,user)
 if(url.pathname.startsWith('/meadow-photo/'))return meadowPhoto(req,url,bucket,user)
 if(url.pathname==='/sheet-sync')return syncSheet(req,env)
 if(url.pathname==='/calendar-feed')return calendarFeed(req,bucket)
 if(url.pathname==='/habits')return habits(req,url,bucket,user)
 if(!['/ledger','/sheet-setup','/calendar-settings'].includes(url.pathname))return reply({},404)
 if(!user)return reply({error:'Sign in required'},401)
 let key='spendwise/accounts/'+encodeURIComponent(user)+'.json'
 let obj=await bucket.get(key)
 let state=obj?await obj.json():null
 if(!obj){
   const legacyKey='spendwise/ledger.json'
   const legacy=await bucket.get(legacyKey)
   if(legacy){
     const ownerState=await legacy.json()
     if(ownerState.user ? ownerState.user===user : email && ownerState.owner===email){
       key=legacyKey
       obj=legacy
       state=ownerState // The R2 body was consumed above; reuse the parsed value.
     }
   }
 }
 state=state??{user,data:{rows:[],budgets:['Food & Drink','Groceries','Shopping','Transport','Travel','Health','Other'].map(name=>[name,''])}}
 if(state.user && state.user!==user)return reply({},403)
 if(url.pathname==='/calendar-settings')return calendarSettings(req,url,bucket,user,key,state)
 if(url.pathname==='/sheet-setup'){
   if(key!=='spendwise/ledger.json'||!env.SHEET_SYNC_KEY)return reply({},403)
   return new Response('Spendwise · Google Sheets setup\n\n1. Open the Spendwise master spreadsheet, then Extensions → Apps Script. Add a new script file.\n2. Paste the code below, save, and run setupSpendwiseSync. Approve the Google prompt.\n3. Return to the spreadsheet when prompted and paste this private connection key: '+env.SHEET_SYNC_KEY+'\n\n'+sheetScript,{headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}})
 }
 const needsStarterPicks=key==='spendwise/ledger.json' && !state.starterPicksAdded
 let revision=obj?.etag??'new'
 const sheetImport = key==='spendwise/ledger.json' && !state.sheetImport720 && env.SPENDWISE_IMPORT_720_0
 if((needsStarterPicks || sheetImport) && req.method==='GET'){
   if(needsStarterPicks)state.data=addStarterPicks(state.data)
   if(sheetImport){
     const imported=Array.from({length:12},(_,i)=>JSON.parse(env['SPENDWISE_IMPORT_720_'+i])).flat()
     if(imported.length!==92 || new Set(imported.map(row=>row[15])).size!==92)return reply({error:'Incomplete spreadsheet import'},503)
     const knownIds=new Set(state.data.rows.map(row=>row[15]))
     state.data.rows.push(...imported.filter(row=>!knownIds.has(row[15])))
     state.sheetImport720=true
   }
   const seeded=await bucket.put(key,JSON.stringify({...state,starterPicksAdded:true}),{onlyIf:{etagMatches:obj.etag}})
   if(!seeded){
     const latest=await bucket.get(key)
     const updated=await latest.json()
     return reply({user,version:latest.etag,data:updated.data})
   }
   revision=seeded.etag
 }
 if(req.method==='GET')return reply({user,version:revision,data:state.data})
 if(req.method!=='PUT'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply({},403)
 const {version,data}=await req.json()
 if(version!==revision)return reply({},409)
 if(!Array.isArray(data?.rows)||data.rows.length<state.data.rows.length||!Array.isArray(data.budgets))return reply({},400)
 if(data.library===undefined && state.data.library)data.library=state.data.library
 if(data.library!==undefined && !Array.isArray(data.library))return reply({},400)
 if(data.planner===undefined && state.data.planner)data.planner=state.data.planner
 if(data.planner!==undefined&&!validPlanner(data.planner))return reply({},400)
 const saved=await bucket.put(key,JSON.stringify({...state,user,data}),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'}})
 return saved?reply({version:saved.etag}):reply({},409)
}}
