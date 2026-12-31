import {Miniflare} from 'miniflare';
import {readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';

// Run the actual built Cloudflare Worker against an isolated in-memory D1 test DB.
const dir=resolve('dist/server'),entry=join(dir,'index.js');
const files=readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.js')||f.endsWith('.mjs')).map(f=>join(dir,f));
const mf=new Miniflare({modules:[entry,...files.filter(f=>f!==entry)].map(path=>({type:'ESModule',path})),modulesRoot:dir,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],bindings:{ADMIN_USERNAME:'isolated-filter-admin',ADMIN_PASSWORD:'isolated-filter-password',ADMIN_SESSION_SECRET:'isolated-filter-signing-key'},d1Persist:false});
try{
 const db=await mf.getD1Database('DB');
 for(const f of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())
  for(const stmt of readFileSync(join('drizzle',f),'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(stmt).run();
 const origin='https://example.test';
 const request=(path,body,cookie)=>mf.dispatchFetch(origin+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',Origin:origin}:{}),...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const ok=async(path,body,cookie)=>{const r=await request(path,body,cookie);assert.equal(r.status,200,await r.clone().text());return r};
 const home=await (await ok('/')).text();
 const expectedYear=Math.max(2027,new Date(Date.now()+330*60_000).getUTCFullYear());
 assert(home.replace(/<!--[^]*?-->/g,'').includes('© '+expectedYear+' ARS Group Overseas. All rights reserved.'),'Public footer year is incorrect');
 console.log('PASS: dynamic public footer year.');
 const login=await ok('/api/admin/login',{username:'isolated-filter-admin',password:'isolated-filter-password'});
 const cookie=login.headers.get('set-cookie').split(';')[0];
 const seed=JSON.parse(readFileSync('lib/catalog-seed.json','utf8'));
 // Add a newly created listing and check it appears even with zero applications.
 seed.jobs.push({...seed.jobs[0],id:'new-test-role',title:'Isolated Crane Operator'});
 await db.prepare('INSERT INTO site_content (key,value) VALUES (?,?)').bind('jobs',JSON.stringify(seed.jobs)).run();
 const jobs=Array.from({length:115},(_,i)=>({id:crypto.randomUUID(),data:JSON.stringify({name:'Delivery fixture '+i,type:'Job enquiry',job:i%2?'bulgaria-coverage-1':'romania-coverage-2',jobTitle:i%2?'Delivery worker':'Delivery Driver',country:i%2?'bulgaria':'romania',...(i%2?{}:{resumeName:'cv.pdf'})}),status:i%2?'Contacted':'New',createdAt:new Date(Date.UTC(2026,11,30,0,i)).toISOString()}));
 jobs.push({id:crypto.randomUUID(),data:JSON.stringify({name:'Historical fixture',type:'Job enquiry',job:'removed-listing',jobTitle:'Carpenter',country:'croatia'}),status:'New',createdAt:'2026-12-30T09:00:00.000Z'});
 jobs.push({id:crypto.randomUUID(),data:JSON.stringify({name:'General fixture',type:'Future opportunities',jobTitle:'Future opportunities',message:'Delivery',resumeName:'future.pdf'}),status:'New',createdAt:'2026-12-31T00:00:00.000Z'});
 for(let i=0;i<jobs.length;i+=25)await db.batch(jobs.slice(i,i+25).map(a=>db.prepare('INSERT INTO applications (id,data,status,created_at) VALUES (?,?,?,?)').bind(a.id,a.data,a.status,a.createdAt)));
 const endpoint='/api/admin/data?';
 const get=async(params)=>await(await ok(endpoint+new URLSearchParams(params),null,cookie)).json();
 const options=await get({scope:'filter-options'});
 assert.equal(options.roles.find(r=>r.value==='role:delivery').count,115);
 assert.equal(options.roles.find(r=>r.value==='role:carpenter').count,1);
 assert.equal(options.roles.find(r=>r.value==='role:isolated crane operator').count,0);
 assert.equal(options.roles.find(r=>r.value==='__no_specific_role').count,1);
 assert(!JSON.stringify(options).includes('Delivery fixture'));
 const first=await get({scope:'applications',role:'role:delivery',page:'1'});
 const second=await get({scope:'applications',role:'role:delivery',page:'2'});
 assert.equal(first.total,115);assert.equal(first.applications.length,25);assert.equal(second.total,115);assert(second.applications.every(a=>!first.applications.some(b=>b.id===a.id)));
 const filters={role:'role:delivery',country:'romania',status:'New',type:'Job enquiry',resume:'yes',from:'2026-12-30T00:00:00.000Z',until:'2026-12-31T00:00:00.000Z'};
 const combined=await get({scope:'applications',...filters});
 assert.equal(combined.total,58);
 const filteredExport=await get({scope:'export',...filters});
 assert.equal(filteredExport.applications.length,58);assert.equal(filteredExport.nextCursor,null);assert(combined.applications.every(a=>filteredExport.applications.some(b=>b.id===a.id)));
 const export1=await get({scope:'export',role:'role:delivery'});assert.equal(export1.applications.length,100);assert(export1.nextCursor);
 const export2=await get({scope:'export',role:'role:delivery',beforeDate:export1.nextCursor.createdAt,beforeId:export1.nextCursor.id});assert.equal(export2.applications.length,15);assert.equal(export2.nextCursor,null);assert.equal(new Set([...export1.applications,...export2.applications].map(a=>a.id)).size,115);
 assert.equal((await get({scope:'applications',role:'role:carpenter'})).total,1);
 assert.equal((await get({scope:'applications',role:'role:isolated crane operator'})).total,0);
 assert.equal((await get({scope:'applications',role:'role:delivery',resume:'no'})).total,57);
 assert.equal((await request(endpoint+'scope=applications&role=invalid',null,cookie)).status,400);
 assert.equal((await request(endpoint+'scope=filter-options')).status,401);
 assert.equal((await request(endpoint+'scope=export&role=role%3Adelivery')).status,401);
 console.log('PASS: actual admin API job-role options, historical applications, filter combinations, private endpoints, count, pagination and complete filtered CSV data.');
}finally{await mf.dispose()}
