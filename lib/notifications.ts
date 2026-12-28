import {env} from 'cloudflare:workers';
import {getDb} from '../db';
import {applications} from '../db/schema';
import {asc,eq,and} from 'drizzle-orm';
const recipient=()=>env.ENQUIRY_NOTIFICATION_EMAIL?.trim()||'';
const cleanText=(v:unknown)=>typeof v==='string'?v:'';
export async function getPendingNotifications(limit:number,onlyId?:string){
 const rows=await getDb().select().from(applications).where(onlyId?and(eq(applications.notificationStatus,'pending'),eq(applications.id,onlyId)):eq(applications.notificationStatus,'pending')).orderBy(asc(applications.createdAt)).limit(Math.max(1,Math.min(25,limit)));
 return rows.map(r=>{
   const d=JSON.parse(r.data) as Record<string,unknown>;
   const ref=r.id.toUpperCase();
   const fields=[
    ['Application reference',ref],['Received at (UTC)',r.createdAt],['Enquiry type',cleanText(d.type)],['Candidate name',cleanText(d.name)],['Email',cleanText(d.email)],['Phone / WhatsApp',cleanText(d.phone)],['Preferred country',cleanText(d.countryName)||cleanText(d.country)||'Open to any country'],['Job / interest',cleanText(d.jobTitle)||cleanText(d.job)||'General enquiry'],['Work experience',cleanText(d.experience)||'Not supplied'],['Message',cleanText(d.message)||'Not supplied'],['Resume',cleanText(d.resumeName)?'Available in the secure admin panel: '+cleanText(d.resumeName):'Not attached'],['Recruitment terms acknowledged',cleanText(d.termsAcknowledged)||'Not recorded'],['Privacy consent',cleanText(d.privacyConsent)||'Not recorded'],['Consent recorded at',cleanText(d.consentRecordedAt)||'Not recorded'],
   ];
   return {id:r.id,reference:ref,to:recipient(),subject:'ARS Group Overseas | New recruitment enquiry | '+ref,body:'New ARS Group Overseas recruitment enquiry\n\n'+fields.map(([label,value])=>label+': '+value).join('\n')+'\n\nView and manage this enquiry in the Admin Dashboard:\n'+(env.PUBLIC_SITE_URL?.replace(/\/$/,'')||'')+'/admin'};
 })
}
export async function markNotificationSent(id:string,messageId:string){
 const db=getDb();const row=await db.select({status:applications.notificationStatus,messageId:applications.notificationMessageId}).from(applications).where(eq(applications.id,id)).get();
 if(!row)throw new Error('Enquiry not found.');
 if(row.status==='sent')return {alreadySent:true,messageId:row.messageId};
 if(row.status!=='pending')throw new Error('This enquiry is not queued for email.');
 await db.update(applications).set({notificationStatus:'sent',notificationSentAt:new Date().toISOString(),notificationMessageId:messageId}).where(and(eq(applications.id,id),eq(applications.notificationStatus,'pending')));
 return {sent:true,id,messageId};
}

// Optional standalone delivery. A verified sender and API key must be set in
// Worker secrets. A failed provider call leaves the enquiry safely queued.
export async function deliverPendingEnquiries(onlyId?:string):Promise<number> {
 const key=env.RESEND_API_KEY,from=env.EMAIL_FROM,to=recipient();
 if(!key||!from||!to)return 0;
 const notifications=await getPendingNotifications(25,onlyId);
 let delivered=0;
 for(const item of notifications){
  if(onlyId&&item.id!==onlyId)continue;
  try{
   const response=await fetch('https://api.resend.com/emails',{
    method:'POST',
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'ars-enquiry-'+item.id},
    body:JSON.stringify({from,to:[to],subject:item.subject,text:item.body}),
    signal:AbortSignal.timeout(7000)
   });
   if(response.status===429||response.status===401||response.status===403)break;
   if(!response.ok)continue;
   const result=await response.json() as {id?:unknown};
   if(typeof result.id!=='string'||!result.id)continue;
   await markNotificationSent(item.id,result.id);
   delivered++;
  }catch{console.warn('Enquiry email remains queued for retry.')}
 }
 return delivered;
}
