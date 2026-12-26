import {Miniflare} from 'miniflare';
import {readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
const dir=resolve('dist/server'),entry=join(dir,'index.js');
const files=readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.js')||f.endsWith('.mjs')).map(f=>join(dir,f));
const mf=new Miniflare({modules:[entry,...files.filter(f=>f!==entry)].map(path=>({type:'ESModule',path})),modulesRoot:dir,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],bindings:{ADMIN_USERNAME:'test-admin',ADMIN_PASSWORD:'isolated-test-password',ADMIN_SESSION_SECRET:'isolated-test-signing-key'},d1Persist:false});
try{
 const db=await mf.getD1Database('DB');
 for(const f of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())
  for(const stmt of readFileSync(join('drizzle',f),'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(stmt).run();
 const origin='https://example.test';
 const request=(path,body,cookie)=>mf.dispatchFetch(origin+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',Origin:origin}:{}),...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const ok=async(path,body,cookie)=>{const r=await request(path,body,cookie);assert.equal(r.status,200,await r.clone().text());return r};
 assert.equal((await request('/api/admin/data')).status,401);
 assert.equal((await request('/api/admin/login',{username:'wrong',password:'wrong'})).status,401);
 const login=await ok('/api/admin/login',{username:'test-admin',password:'isolated-test-password'});
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const before=await(await ok('/api/content')).json();
 assert(before.countries.length>0);
 const admin=await(await ok('/api/admin/data',null,cookie)).json();
 admin.catalog.settings.heroTitle='Isolated test homepage';
 await ok('/api/admin/data',{action:'save',catalog:admin.catalog},cookie);
 assert.equal((await(await ok('/api/content')).json()).settings.heroTitle,'Isolated test homepage');
 const page=await ok('/');assert.match(await page.text(),/Isolated test homepage/);
 const candidate={name:'Test Candidate',email:'candidate@example.test',phone:'+10000000000',country:'',job:'',experience:'Test only',message:'Isolated smoke test',consent:true,type:'Consultation'};
 const applied=await(await ok('/api/apply',candidate)).json();assert(applied.reference);
 const lead=(await(await ok('/api/admin/data',null,cookie)).json()).applications.find(a=>a.id===applied.reference.toLowerCase());
 assert.equal(lead.notificationStatus,'pending');assert.equal(lead.data.privacyConsent,'Yes');
 await ok('/api/admin/data',{action:'status',id:lead.id,status:'Contacted'},cookie);
 const track=await(await ok('/api/track',{reference:applied.reference,email:candidate.email})).json();assert.equal(track.status,'Contacted');
 assert.equal((await request('/api/admin/data',{action:'delete',id:lead.id})).status,401);
 assert.equal((await request('/mcp',{method:'tools/call'})).status,404);
 await ok('/api/admin/data',{action:'delete',id:lead.id},cookie);
 assert.equal((await(await ok('/api/admin/data',null,cookie)).json()).applications.length,0);
 console.log('PASS: authenticated admin, catalog publication, SSR, persistent form + consent, queued email, status tracking, private API, deletion.');
}finally{await mf.dispose()}
