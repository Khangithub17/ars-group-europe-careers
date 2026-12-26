import {getDb} from '../../../db';
import {applications} from '../../../db/schema';
import {eq} from 'drizzle-orm';
import {json,clean,sameOrigin} from '../../../lib/server';
export async function POST(req:Request){if(!sameOrigin(req))return json({error:'Invalid origin'},403);try{const body=await req.json() as Record<string,unknown>;const id=clean(body.reference,50).toLowerCase();const email=clean(body.email,160).toLowerCase();if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)||!email)return json({error:'Enter the full enquiry reference and email address.'},400);
const row=await getDb().select().from(applications).where(eq(applications.id,id)).get();if(!row)return json({error:'No enquiry found. Check your reference and email.'},404);
const data=JSON.parse(row.data);if(typeof data.email!=='string'||data.email.trim().toLowerCase()!==email)return json({error:'No enquiry found. Check your reference and email.'},404);
return json({status:row.status,createdAt:row.createdAt,type:data.type});
}catch(e){console.error(e);return json({error:'Unable to check your enquiry right now.'},500)}}
