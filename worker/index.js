const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const reply=(data,status=200)=>Response.json(data,{status,headers})
export default {async fetch(req,env){
 const url=new URL(req.url)
 const user=req.headers.get('oai-authenticated-user-id')
 const email=req.headers.get('oai-authenticated-user-email')?.toLowerCase()
 const key='spendwise/ledger.json'
 const bucket=env.BUCKET
 // One-time provisioning through the owner-private Sites service boundary.
 if(url.pathname==='/initialize' && !user && req.method==='POST' && req.headers.get('x-initialize')==='ledger'){
   const payload=await req.json()
   if(!payload.owner||!payload.data?.rows?.length)return reply({},400)
   const saved=await bucket.put(key,JSON.stringify(payload),{onlyIf:{etagDoesNotMatch:'*'}})
   return reply({count:payload.data.rows.length},saved?201:409)
 }
 if(url.pathname==='/manifest.webmanifest')return Response.json(manifest,{headers:{'Content-Type':'application/manifest+json'}})
 if(Object.hasOwn(icons,url.pathname))return new Response(Uint8Array.from(atob(icons[url.pathname]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png'}})
 if(!user)return reply({error:'Sign in required'},401)
 if(url.pathname==='/')return new Response(html,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; object-src 'none'; base-uri 'none'; form-action 'none'"}})
 if(url.pathname!=='/ledger')return reply({},404)
 const obj=await bucket.get(key)
 if(!obj)return reply({error:'Waiting for initial ledger import.'},503)
 const state=await obj.json()
 if(state.user?state.user!==user:!email||state.owner!==email)return reply({},403)
 if(req.method==='GET')return reply({user,version:obj.etag,data:state.data})
 if(req.method!=='PUT'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply({},403)
 const {version,data}=await req.json()
 if(version!==obj.etag)return reply({},409)
 if(!Array.isArray(data?.rows)||data.rows.length<state.data.rows.length||!Array.isArray(data.budgets))return reply({},400)
 const saved=await bucket.put(key,JSON.stringify({...state,user,data}),{onlyIf:{etagMatches:obj.etag}})
 return saved?reply({version:saved.etag}):reply({},409)
}}
