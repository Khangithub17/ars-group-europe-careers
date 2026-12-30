import {changeAdminPassword,json,sameOrigin} from '../../../../lib/server';
export const dynamic='force-dynamic';
export async function POST(req:Request){
 if(!sameOrigin(req))return json({error:'Invalid origin'},403);
 try{
  const data=await req.json().catch(()=>null);
  if(!data||typeof data.currentPassword!=='string'||typeof data.newPassword!=='string'||typeof data.confirmPassword!=='string'||[data.currentPassword,data.newPassword,data.confirmPassword].some((p:string)=>p.length>256))return json({error:'Enter all three password fields.'},400);
  const result=await changeAdminPassword(req,data.currentPassword,data.newPassword,data.confirmPassword);
  if(result.status!==200)return json({error:result.error},result.status);
  return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':'ars_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'}});
 }catch(err){console.error('Administrator password change failed',err instanceof Error?err.name:'Error');return json({error:'Unable to change password. Please try again.'},500)}
}
