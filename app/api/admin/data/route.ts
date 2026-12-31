import {json,isAdmin,readCatalog,saveCatalog,getApplicationsPage,getApplicationsExport,getEnquiryFilterOptions,updateApplication,deleteApplication,validCatalog,sameOrigin} from '../../../../lib/server';
import {parseEnquiryFilter} from '../../../../lib/enquiry-filters';
import {inquiryStatuses} from '../../../../lib/catalog';
import {invalidatePublicCatalog} from '../../../../lib/public-catalog';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 if(!await isAdmin(req))return json({error:'Admin sign-in required'},401);
 try{
  const params=new URL(req.url).searchParams,scope=params.get('scope');
  if(scope==='filter-options')return json(await getEnquiryFilterOptions());
  let filter;try{filter=parseEnquiryFilter(params,inquiryStatuses)}catch(e){return json({error:e instanceof Error?e.message:'Invalid enquiry filters.'},400)}
  if(scope==='export'){
   const beforeDate=params.get('beforeDate'),beforeId=params.get('beforeId');
   if((beforeDate||beforeId)&&(!beforeDate||!beforeId||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(beforeDate)||!(/^[a-f0-9-]{36}$/i.test(beforeId))))return json({error:'Invalid export cursor'},400);
   return json(await getApplicationsExport(filter,beforeDate&&beforeId?{createdAt:beforeDate,id:beforeId}:undefined));
  }
  const requested=Number(params.get('page')||1);
  const page=Number.isSafeInteger(requested)&&requested>0?requested:1;
  const data=await getApplicationsPage({...filter,page});
  return json(scope==='applications'?data:{catalog:await readCatalog(),...data});
 }catch(e){console.error(e);return json({error:'Could not load admin data'},500)}
}
export async function POST(req:Request){
 if(!sameOrigin(req)||!await isAdmin(req))return json({error:'Admin sign-in required'},401);
 try{
  const x=await req.json() as Record<string,any>;
  if(x.action==='save'){
   if(!validCatalog(x.catalog))return json({error:'Invalid catalog. Check required fields, country references and unique IDs.'},400);
   const catalog=await saveCatalog(x.catalog);invalidatePublicCatalog();return json({ok:true,catalog});
  }else if(x.action==='status'){await updateApplication(x.id,x.status)}else if(x.action==='delete'){await deleteApplication(x.id)}else return json({error:'Invalid action'},400);
  return json({ok:true})
 }catch(e){console.error(e);return json({error:'Unable to save changes.'},500)}
}
