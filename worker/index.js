const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const reply=(data,status=200)=>Response.json(data,{status,headers})
export default {async fetch(req,env){
 const url=new URL(req.url)
 const user=req.headers.get('oai-authenticated-user-id')
 const email=req.headers.get('oai-authenticated-user-email')?.toLowerCase()
 const bucket=env.BUCKET
 if(url.pathname==='/manifest.webmanifest')return Response.json(manifest,{headers:{'Content-Type':'application/manifest+json'}})
 if(Object.hasOwn(icons,url.pathname))return new Response(Uint8Array.from(atob(icons[url.pathname]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png'}})
 if(url.pathname==='/')return new Response(user ? html : welcome,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; object-src 'none'; base-uri 'none'; form-action 'none'"}})
 if(url.pathname!=='/ledger')return reply({},404)
 if(!user)return reply({error:'Sign in required'},401)
 let key='spendwise/accounts/'+encodeURIComponent(user)+'.json'
 let obj=await bucket.get(key)
 if(!obj){
   const legacyKey='spendwise/ledger.json'
   const legacy=await bucket.get(legacyKey)
   if(legacy){
     const ownerState=await legacy.json()
     if(ownerState.user ? ownerState.user===user : email && ownerState.owner===email){
       key=legacyKey
       obj=legacy
     }
   }
 }
 const state=obj?await obj.json():{user,data:{rows:[],budgets:['Food & Drink','Groceries','Shopping','Transport','Travel','Health','Other'].map(name=>[name,''])}}
 if(state.user && state.user!==user)return reply({},403)
 const revision=obj?.etag??'new'
 if(req.method==='GET')return reply({user,version:revision,data:state.data})
 if(req.method!=='PUT'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply({},403)
 const {version,data}=await req.json()
 if(version!==revision)return reply({},409)
 if(!Array.isArray(data?.rows)||data.rows.length<state.data.rows.length||!Array.isArray(data.budgets))return reply({},400)
 if(data.library===undefined && state.data.library)data.library=state.data.library
 if(data.library!==undefined && !Array.isArray(data.library))return reply({},400)
 const saved=await bucket.put(key,JSON.stringify({...state,user,data}),{onlyIf:obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'}})
 return saved?reply({version:saved.etag}):reply({},409)
}}
