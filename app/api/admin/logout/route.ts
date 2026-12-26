import {sameOrigin,json} from '../../../../lib/server';
export async function POST(req:Request){if(!sameOrigin(req))return json({error:'Invalid origin'},403);return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json','Set-Cookie':'ars_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'}})}
