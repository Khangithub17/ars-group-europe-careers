import {env} from 'cloudflare:workers';
import {getDb} from '../db';
import {content,applications,adminLoginAttempts} from '../db/schema';
import {initialCatalog, type Catalog, inquiryStatuses, normalizeCatalogBrand, validWhatsAppChannel} from './catalog';
import {eq,sql,lt,inArray} from 'drizzle-orm';
import {adminAuth,credentialKey} from './admin-auth';
import {buildEnquiryWhere,makeFilterOptions,pairsForRole,jobExpr,titleExpr,countryExpr,type EnquiryFilter,type RolePair,type EnquiryGroup} from './enquiry-filters';
import {type Resume,RESUME_CHUNK_BYTES,MAX_RESUME_BYTES} from './resume';
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, no-cache, must-revalidate, max-age=0','Pragma':'no-cache'}});
export async function readCatalog():Promise<Catalog>{
 const rows=await getDb().select().from(content).where(inArray(content.key,['countries','jobs','agencies','settings']));
 const result=structuredClone(initialCatalog);
 for (const row of rows) if(row.key in result) {
  const value=JSON.parse(row.value);
  if(row.key==='settings') result.settings={...result.settings,...value};
  else (result as unknown as Record<string,unknown>)[row.key]=value;
 }
 return normalizeCatalogBrand(result);
}
export async function saveCatalog(data:Catalog){
 data=normalizeCatalogBrand(data);
 const db=getDb();
 const keys=['countries','jobs','agencies','settings'] as const;
 // Commit all sections in one statement so visitors never see a partial edit.
 await db.insert(content).values(keys.map(key=>({key,value:JSON.stringify(data[key])})))
  .onConflictDoUpdate({target:content.key,set:{value:sql`excluded.value`}});
 const confirmed=await readCatalog();
 if(keys.some(key=>JSON.stringify(confirmed[key])!==JSON.stringify(data[key]))) throw Error('Website changes could not be confirmed in the database.');
 return confirmed;
}
type ApplicationRow={id:string;data:string;status:string;createdAt:string;notificationStatus:string;notificationSentAt:string|null;notificationMessageId:string|null};
type ExportCursor={createdAt:string;id:string};
const applicationColumns='id,data,status,created_at AS createdAt,notification_status AS notificationStatus,notification_sent_at AS notificationSentAt,notification_message_id AS notificationMessageId';
export async function getEnquiryFilterOptions(){
 const db=env.DB;if(!db)throw Error('Database unavailable');
 const catalog=await readCatalog();
 // Only distinct recruitment metadata and aggregate counts, never candidate details.
 const groups=await db.prepare("SELECT "+jobExpr+" AS job,"+titleExpr+" AS title,"+countryExpr+" AS country,coalesce(trim(cast(json_extract(data,'$.countryName') as text)),'') AS countryName,count(*) AS count FROM applications GROUP BY 1,2,3,4").all<EnquiryGroup>();
 return makeFilterOptions(catalog.jobs,catalog.countries,groups.results);
}
async function filterApplications(filter:EnquiryFilter){
 const db=env.DB;if(!db)throw Error('Database unavailable');
 let rolePairs:string[][]=[];
 if(filter.role){
  const catalog=await readCatalog();
  const pairs=await db.prepare("SELECT DISTINCT "+jobExpr+" AS job,"+titleExpr+" AS title FROM applications").all<RolePair>();
  rolePairs=pairsForRole(filter.role,pairs.results,catalog.jobs);
 }
 return buildEnquiryWhere(filter,rolePairs);
}
const whereClause=(conditions:string[])=>conditions.length?' WHERE '+conditions.join(' AND '):'';
const decodeApplications=(rows:ApplicationRow[])=>rows.map(r=>({...r,data:JSON.parse(r.data)}));
export async function getApplicationsPage(filter:EnquiryFilter&{page?:number}){
 const db=env.DB;if(!db)throw Error('Database unavailable');
 const pageSize=25,{conditions,bindings}=await filterApplications(filter),where=whereClause(conditions);
 const total=Number((await db.prepare('SELECT count(*) AS n FROM applications'+where).bind(...bindings).first<{n:number}>())?.n||0);
 const page=Math.min(Math.max(1,Math.floor(filter.page||1)),Math.max(1,Math.ceil(total/pageSize)));
 const result=await db.prepare('SELECT '+applicationColumns+' FROM applications'+where+' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?').bind(...bindings,pageSize,(page-1)*pageSize).all<ApplicationRow>();
 const applications=decodeApplications(result.results);
 const newCount=Number((await db.prepare("SELECT count(*) AS n FROM applications WHERE status='New'").first<{n:number}>())?.n||0);
 const recentApplications=!where&&page===1?applications.slice(0,5):decodeApplications((await db.prepare('SELECT '+applicationColumns+' FROM applications ORDER BY created_at DESC,id DESC LIMIT 5').all<ApplicationRow>()).results);
 return {applications,total,page,pageSize,newCount,recentApplications};
}
export async function getApplicationsExport(filter:EnquiryFilter,cursor?:ExportCursor){
 const db=env.DB;if(!db)throw Error('Database unavailable');
 const {conditions,bindings}=await filterApplications(filter);
 if(cursor){conditions.push('(created_at < ? OR (created_at = ? AND id < ?))');bindings.push(cursor.createdAt,cursor.createdAt,cursor.id)}
 const result=await db.prepare('SELECT '+applicationColumns+' FROM applications'+whereClause(conditions)+' ORDER BY created_at DESC,id DESC LIMIT 101').bind(...bindings).all<ApplicationRow>();
 const page=result.results.slice(0,100),last=page.at(-1);
 return {applications:decodeApplications(page),nextCursor:result.results.length>100&&last?{createdAt:last.createdAt,id:last.id}:null};
}
export async function createApplication(data:Record<string,string>,resume?:Resume){
 const id=crypto.randomUUID(),createdAt=new Date().toISOString();
 if(!resume){await getDb().insert(applications).values({id,data:JSON.stringify(data),createdAt,status:'New',notificationStatus:'pending'});return id}
 const db=env.DB;if(!db)throw Error('Database unavailable');
 const metadata={...data,resumeName:resume.name,resumeType:resume.mime,resumeSize:String(resume.bytes.byteLength)};
 const statements=[db.prepare('INSERT INTO applications (id,data,status,created_at,notification_status) VALUES (?,?,?,?,?)').bind(id,JSON.stringify(metadata),'New',createdAt,'pending')];
 for(let offset=0,part=0;offset<resume.bytes.byteLength;offset+=RESUME_CHUNK_BYTES,part++){
  const bytes=resume.bytes.slice(offset,offset+RESUME_CHUNK_BYTES);
  statements.push(db.prepare('INSERT INTO resume_chunks (application_id,part,bytes) VALUES (?,?,?)').bind(id,part,bytes.buffer));
 }
 // Atomic: never save a partial CV or enquiry.
 await db.batch(statements);return id;
}
export async function readResume(id:string){
 const db=env.DB;if(!db)return null;
 const row=await db.prepare('SELECT data FROM applications WHERE id = ?').bind(id).first<{data:string}>();
 if(!row)return null;
 const meta=JSON.parse(row.data) as Record<string,string>;
 if(!meta.resumeName||!meta.resumeType||!meta.resumeSize)return null;
 const size=Number(meta.resumeSize);if(!Number.isSafeInteger(size)||size<1||size>MAX_RESUME_BYTES)return null;
 const r=await db.prepare('SELECT part, bytes FROM resume_chunks WHERE application_id = ? ORDER BY part').bind(id).all<{part:number;bytes:number[]|ArrayBuffer}>();
 const all=new Uint8Array(size);let offset=0;
 for(let i=0;i<r.results.length;i++){const part=r.results[i];if(part.part!==i)return null;const bytes=new Uint8Array(part.bytes as ArrayBuffer);if(offset+bytes.length>size)return null;all.set(bytes,offset);offset+=bytes.length}
 if(offset!==size)return null;
 return {name:meta.resumeName,mime:meta.resumeType,bytes:all};
}
// Both limits use the existing private table with a purpose-separated HMAC.
async function allowPublicAttempt(req:Request,purpose:string,limit:number,windowMs:number){
 const db=env.DB;if(!db||!env.ADMIN_SESSION_SECRET)return false;
 const key=await signature(purpose+':'+ (req.headers.get('cf-connecting-ip')||'unknown'));
 const windowStart=Math.floor(Date.now()/windowMs)*windowMs;
 // Denied requests do not keep incrementing or writing the capped counter.
 const row=await db.prepare('INSERT INTO resume_upload_attempts (key, attempts, window_start) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start=excluded.window_start THEN attempts+1 ELSE 1 END, window_start=excluded.window_start WHERE window_start<>excluded.window_start OR attempts<? RETURNING attempts').bind(key,windowStart,limit).first<{attempts:number}>();
 return !!row&&row.attempts<=limit;
}
export const allowEnquiry=(req:Request)=>allowPublicAttempt(req,'enquiry',40,600000);
export const allowResumeUpload=(req:Request)=>allowPublicAttempt(req,'resume-upload',10,1800000);
export async function cleanPublicAttempts(){
 if(env.DB)await env.DB.prepare('DELETE FROM resume_upload_attempts WHERE window_start < ?').bind(Date.now()-7200000).run();
}
export async function updateApplication(id:string,status:string){if(!inquiryStatuses.includes(status)) throw Error('Invalid status');await getDb().update(applications).set({status}).where(eq(applications.id,id));}
export async function deleteApplication(id:string){const db=env.DB;if(!db)throw Error('Database unavailable');await db.batch([db.prepare('DELETE FROM resume_chunks WHERE application_id = ?').bind(id),db.prepare('DELETE FROM applications WHERE id = ?').bind(id)])}
const encoder=new TextEncoder();
async function signature(value:string){const pw=env.ADMIN_SESSION_SECRET;if(!pw) return '';const key=await crypto.subtle.importKey('raw',encoder.encode(pw),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
// Use one reserved server-only D1 row, excluded from public catalog reads and writes.
// This requires no schema migration and never places credentials in site settings.
function auth(){
 const db=env.DB;
 if(!db)throw Error('Database unavailable');
 return adminAuth({username:env.ADMIN_USERNAME||'',initialPassword:env.ADMIN_PASSWORD||'',secret:env.ADMIN_SESSION_SECRET||''},{
  async read(){return (await db.prepare('SELECT value FROM site_content WHERE key=?').bind(credentialKey).first<{value:string}>())?.value??null},
  async compareAndSet(previous,next){
   const result=previous===null
    ?await db.prepare('INSERT INTO site_content (key,value) VALUES (?,?) ON CONFLICT(key) DO NOTHING').bind(credentialKey,next).run()
    :await db.prepare('UPDATE site_content SET value=? WHERE key=? AND value=?').bind(next,credentialKey,previous).run();
   return result.meta.changes===1;
  }
 });
}
function adminToken(req:Request){return req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('ars_admin='))?.slice(10)}
async function adminAttempt(req:Request,purpose:string){
 const windowStart=Math.floor(Date.now()/600000)*600000;
 const ip=req.headers.get('cf-connecting-ip')||'unknown';
 const key=await signature(purpose+':'+ip);
 const db=getDb();
 await db.delete(adminLoginAttempts).where(lt(adminLoginAttempts.windowStart,windowStart-600000));
 const [attempt]=await db.insert(adminLoginAttempts).values({key,attempts:1,windowStart})
  .onConflictDoUpdate({target:adminLoginAttempts.key,set:{attempts:sql`CASE WHEN ${adminLoginAttempts.windowStart} = ${windowStart} THEN ${adminLoginAttempts.attempts} + 1 ELSE 1 END`,windowStart}})
  .returning({attempts:adminLoginAttempts.attempts});
 return {allowed:attempt.attempts<=8,clear:()=>db.delete(adminLoginAttempts).where(eq(adminLoginAttempts.key,key))};
}
export async function login(req:Request,username:string,password:string){
 if(!env.ADMIN_USERNAME||!env.ADMIN_PASSWORD||!env.ADMIN_SESSION_SECRET)throw Error('Admin login is not configured');
 const attempt=await adminAttempt(req,'login-attempt');
 if(!attempt.allowed)return {rateLimited:true as const,token:null};
 const token=await auth().login(username,password);
 if(token)await attempt.clear();
 return {rateLimited:false as const,token};
}
export async function isAdmin(req:Request){const token=adminToken(req);return !!token&&await auth().isAdmin(token)}
export async function changeAdminPassword(req:Request,current:string,next:string,confirmation:string){
 const token=adminToken(req),service=auth();
 if(!await service.isAdmin(token))return {status:401,error:'Please sign in again.'};
 const attempt=await adminAttempt(req,'password-change-attempt');
 if(!attempt.allowed)return {status:429,error:'Too many attempts. Please try again in 10 minutes.'};
 return service.rotate(token,current,next,confirmation);
}
export function sameOrigin(req:Request){const origin=req.headers.get('origin');return !origin||origin===new URL(req.url).origin||origin===('https://'+req.headers.get('host'))}
export function clean(x:unknown,max=300){return typeof x==='string'?x.trim().slice(0,max):''}
export function validCatalog(x:any):x is Catalog {
 if (!x||!Array.isArray(x.countries)||!Array.isArray(x.jobs)||!Array.isArray(x.agencies)||!x.settings||x.countries.length>200||x.jobs.length>1000||x.agencies.length>500||JSON.stringify(x).length>500000)return false;
 const valid=(rows:any[],keys:string[])=>rows.every(r=>r&&keys.every(k=>typeof r[k]==='string'&&r[k].length<5000)&&r.id&&typeof r.active==='boolean')&&new Set(rows.map(r=>r.id)).size===rows.length;
 return valid(x.countries,['id','name','flag','region','summary'])&&valid(x.jobs,['id','title','country','category','location','salary','experience','contract','description','requirements','benefits','status','source','deadline'])&&x.jobs.every((j:any)=>x.countries.some((c:any)=>c.id===j.country))&&valid(x.agencies,['id','name','countries','specialty','description','website','contact','verification'])&&x.agencies.every((a:any)=>Number.isFinite(a.rank)&&(!a.website||/^https:\/\//i.test(a.website)))&&Object.keys(initialCatalog.settings).every(k=>typeof x.settings[k]==='string'&&x.settings[k].length<4000)&&(!x.settings.whatsappChannelUrl||validWhatsAppChannel(x.settings.whatsappChannelUrl))
}
