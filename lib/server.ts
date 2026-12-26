import {env} from 'cloudflare:workers';
import {getDb} from '../db';
import {content,applications,adminLoginAttempts} from '../db/schema';
import {initialCatalog, type Catalog, inquiryStatuses} from './catalog';
import {eq,desc,sql,lt} from 'drizzle-orm';
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, no-cache, must-revalidate, max-age=0','Pragma':'no-cache'}});
export async function readCatalog():Promise<Catalog>{
 const rows=await getDb().select().from(content);
 const result=structuredClone(initialCatalog);
 for (const row of rows) if(row.key in result) {
  const value=JSON.parse(row.value);
  if(row.key==='settings') result.settings={...result.settings,...value};
  else (result as unknown as Record<string,unknown>)[row.key]=value;
 }
 return result;
}
export async function saveCatalog(data:Catalog){
 const db=getDb();
 const keys=['countries','jobs','agencies','settings'] as const;
 // Commit all sections in one statement so visitors never see a partial edit.
 await db.insert(content).values(keys.map(key=>({key,value:JSON.stringify(data[key])})))
  .onConflictDoUpdate({target:content.key,set:{value:sql`excluded.value`}});
 const confirmed=await readCatalog();
 if(keys.some(key=>JSON.stringify(confirmed[key])!==JSON.stringify(data[key]))) throw Error('Website changes could not be confirmed in the database.');
 return confirmed;
}
export async function getApplications(){const rows=await getDb().select().from(applications).orderBy(desc(applications.createdAt));return rows.map(r=>({...r,data:JSON.parse(r.data)}));}
export async function createApplication(data:Record<string,string>){const id=crypto.randomUUID();await getDb().insert(applications).values({id,data:JSON.stringify(data),createdAt:new Date().toISOString(),status:'New',notificationStatus:'pending'});return id;}
export async function updateApplication(id:string,status:string){if(!inquiryStatuses.includes(status)) throw Error('Invalid status');await getDb().update(applications).set({status}).where(eq(applications.id,id));}
export async function deleteApplication(id:string){await getDb().delete(applications).where(eq(applications.id,id))}
const encoder=new TextEncoder();
async function signature(value:string){const pw=env.ADMIN_SESSION_SECRET;if(!pw) return '';const key=await crypto.subtle.importKey('raw',encoder.encode(pw),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0}
export async function login(req:Request,username:string,password:string){
 if(!env.ADMIN_USERNAME||!env.ADMIN_PASSWORD||!env.ADMIN_SESSION_SECRET)throw Error('Admin login is not configured');
 const windowStart=Math.floor(Date.now()/600000)*600000;
 const ip=req.headers.get('cf-connecting-ip')||'unknown';
 const key=await signature('login-attempt:'+ip);
 const db=getDb();
 await db.delete(adminLoginAttempts).where(lt(adminLoginAttempts.windowStart,windowStart-600000));
 const [attempt]=await db.insert(adminLoginAttempts).values({key,attempts:1,windowStart})
  .onConflictDoUpdate({target:adminLoginAttempts.key,set:{attempts:sql`CASE WHEN ${adminLoginAttempts.windowStart} = ${windowStart} THEN ${adminLoginAttempts.attempts} + 1 ELSE 1 END`,windowStart}})
  .returning({attempts:adminLoginAttempts.attempts});
 if(attempt.attempts>8)return {rateLimited:true as const,token:null};
 if(!safeEqual(username,env.ADMIN_USERNAME)||!safeEqual(password,env.ADMIN_PASSWORD))return {rateLimited:false as const,token:null};
 await db.delete(adminLoginAttempts).where(eq(adminLoginAttempts.key,key));
 const v=String(Date.now()+8*3600000)+'.'+crypto.randomUUID();
 return {rateLimited:false as const,token:v+'.'+await signature(v)}
}
export async function isAdmin(req:Request){const token=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('ars_admin='))?.slice(10);if(!token||!env.ADMIN_PASSWORD||!env.ADMIN_SESSION_SECRET)return false;const parts=token.split('.');if(parts.length!==3||!(Number(parts[0])>Date.now()))return false;return safeEqual(parts[2],await signature(parts.slice(0,2).join('.')))}
export function sameOrigin(req:Request){const origin=req.headers.get('origin');return !origin||origin===new URL(req.url).origin||origin===('https://'+req.headers.get('host'))}
export function clean(x:unknown,max=300){return typeof x==='string'?x.trim().slice(0,max):''}
export function validCatalog(x:any):x is Catalog {
 if (!x||!Array.isArray(x.countries)||!Array.isArray(x.jobs)||!Array.isArray(x.agencies)||!x.settings||x.countries.length>200||x.jobs.length>1000||x.agencies.length>500||JSON.stringify(x).length>500000)return false;
 const valid=(rows:any[],keys:string[])=>rows.every(r=>r&&keys.every(k=>typeof r[k]==='string'&&r[k].length<5000)&&r.id&&typeof r.active==='boolean')&&new Set(rows.map(r=>r.id)).size===rows.length;
 return valid(x.countries,['id','name','flag','region','summary'])&&valid(x.jobs,['id','title','country','category','location','salary','experience','contract','description','requirements','benefits','status','source','deadline'])&&x.jobs.every((j:any)=>x.countries.some((c:any)=>c.id===j.country))&&valid(x.agencies,['id','name','countries','specialty','description','website','contact','verification'])&&x.agencies.every((a:any)=>Number.isFinite(a.rank)&&(!a.website||/^https:\/\//i.test(a.website)))&&Object.keys(initialCatalog.settings).every(k=>typeof x.settings[k]==='string'&&x.settings[k].length<4000)
}
