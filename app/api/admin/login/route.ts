import {json,login,sameOrigin} from '../../../../lib/server';
export async function POST(req:Request){
 if(!sameOrigin(req))return json({error:'Invalid origin'},403);
 try{
  const {username,password}=await req.json() as {username?:unknown;password?:unknown};
  const result=await login(req,typeof username==='string'?username.trim():'',typeof password==='string'?password:'');
  if(result.rateLimited)return json({error:'Too many attempts. Please try again in 10 minutes.'},429);
  if(!result.token)return json({error:'Incorrect username or password.'},401);
  return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':'ars_admin='+result.token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800'}});
 }catch(e){console.error('Admin login failed',e);return json({error:'Login unavailable. Please try again.'},500)}
}
