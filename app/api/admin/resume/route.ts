import {isAdmin,json,readResume} from '../../../../lib/server';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 if(!await isAdmin(req))return json({error:'Admin sign-in required'},401);
 const id=new URL(req.url).searchParams.get('id')||'';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))return json({error:'Invalid enquiry'},400);
 try{
  const resume=await readResume(id);if(!resume)return json({error:'Resume not found'},404);
  return new Response(resume.bytes,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(resume.name),'Content-Length':String(resume.bytes.byteLength),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'X-Frame-Options':'DENY'}});
 }catch{return json({error:'Could not download resume'},500)}
}
