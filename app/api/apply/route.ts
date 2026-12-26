import {deliverPendingEnquiries} from '../../../lib/notifications';
import {readCatalog,json,clean,createApplication,sameOrigin} from '../../../lib/server';
export async function POST(req:Request){
 try{
  if(!sameOrigin(req))return json({error:'Invalid origin'},403);
  const x=await req.json() as Record<string,unknown>;
  const data={name:clean(x.name,100),phone:clean(x.phone,40),email:clean(x.email,160),country:clean(x.country,100),job:clean(x.job,100),experience:clean(x.experience,200),message:clean(x.message,1500),type:clean(x.type,50)||'Consultation'};
  if(!data.name||!/^\+?[0-9\s()\-]{7,25}$/.test(data.phone)||!/^\S+@\S+\.\S+$/.test(data.email)||x.consent!==true)return json({error:'Enter your name, valid phone and email, and acknowledge privacy consent.'},400);
  const catalog=await readCatalog();
  const country=catalog.countries.find(c=>c.id===data.country&&c.active);
  const job=catalog.jobs.find(j=>j.id===data.job&&j.active&&j.status!=='Closed'&&j.country===data.country);
  if(data.country&&!country)return json({error:'Choose an available country.'},400);
  if(data.job&&!job)return json({error:'This listing is unavailable.'},400);
  const id=await createApplication({...data,countryName:country?.name||'Open to any country',jobTitle:job?.title||'General enquiry',privacyConsent:'Yes',consentRecordedAt:new Date().toISOString()});
  try{await deliverPendingEnquiries(id)}catch{console.warn('Enquiry saved; email remains queued.')}
  return json({ok:true,reference:id.toUpperCase()});
 }catch(e){console.error(e);return json({error:'Could not save enquiry. Try again or contact us.'},500)}
}
