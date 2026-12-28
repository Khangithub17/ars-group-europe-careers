import {deliverPendingEnquiries} from '../../../lib/notifications';
import {readCatalog,json,clean,createApplication,sameOrigin,allowEnquiry,allowResumeUpload} from '../../../lib/server';
import {readApplyBody,validateResume,type Resume} from '../../../lib/resume';
const checked=(x:unknown)=>x===true||x==='on'||x==='true';
export async function POST(req:Request){
 try{
  if(!sameOrigin(req))return json({error:'Invalid origin'},403);
  let x:Record<string,unknown>;let resume:Resume|undefined;
  try{x=await readApplyBody(req);if(clean(x.company_website,500))return json({error:'Unable to accept this enquiry. Please leave the extra website field blank.'},400);resume=await validateResume(x.resume)}catch(e){return json({error:e instanceof Error?e.message:'Invalid form or resume.'},400)}
  const type=clean(x.type,50)||'Consultation';
  if(!['Consultation','Job enquiry','Country interest','Future opportunities'].includes(type))return json({error:'Unknown enquiry type.'},400);
  const data={name:clean(x.name,100),phone:clean(x.phone,40),email:clean(x.email,160),country:clean(x.country,100),job:clean(x.job,100),experience:clean(x.experience,200),message:clean(x.message,1500),type};
  if(!data.name||!/^\+?[0-9\s()\-]{7,25}$/.test(data.phone)||!/^\S+@\S+\.\S+$/.test(data.email)||!checked(x.consent))return json({error:'Enter your name, valid phone and email, and acknowledge privacy consent.'},400);
  if(type==='Future opportunities'&&(!resume||data.job))return json({error:'Upload your resume to register for future opportunities.'},400);
  if(type==='Job enquiry'&&!data.job)return json({error:'Select a job listing.'},400);
  if(data.job&&type!=='Job enquiry')return json({error:'Invalid job enquiry.'},400);
  if((data.job||type==='Future opportunities')&&!checked(x.terms))return json({error:'Please acknowledge the recruitment terms and fee notice.'},400);
  if(!await allowEnquiry(req))return json({error:'Too many enquiries from this connection. Please try again in a few minutes or contact us on WhatsApp.'},429);
  const catalog=await readCatalog();
  const country=catalog.countries.find(c=>c.id===data.country&&c.active);
  const job=catalog.jobs.find(j=>j.id===data.job&&j.active&&j.status!=='Closed'&&j.country===data.country);
  if(data.country&&!country)return json({error:'Choose an available country.'},400);
  if(data.job&&!job)return json({error:'This listing is unavailable.'},400);
  if(resume&&!await allowResumeUpload(req))return json({error:'Too many CV uploads. Try again later or contact the recruitment team.'},429);
  const now=new Date().toISOString();
  const id=await createApplication({...data,countryName:country?.name||'Open to any country',jobTitle:job?.title||(type==='Future opportunities'?'Future opportunities':'General enquiry'),privacyConsent:'Yes',consentRecordedAt:now,...(data.job||type==='Future opportunities'?{termsAcknowledged:'Yes',termsRecordedAt:now,feeDisclosure:catalog.settings.feeNotice}:{}),...(type==='Future opportunities'?{futureContactConsent:'Yes'}:{})},resume);
  try{await deliverPendingEnquiries(id)}catch{console.warn('Enquiry saved; email remains queued.')}
  return json({ok:true,reference:id.toUpperCase()});
 }catch(e){console.error('Could not save enquiry',e instanceof Error?e.name:'Unknown');return json({error:'Could not save enquiry. Try again or contact us.'},500)}
}
