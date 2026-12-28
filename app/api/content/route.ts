import {json} from '../../../lib/server';
import {readPublicCatalog} from '../../../lib/public-catalog';
export const dynamic='force-dynamic';
export async function GET(req:Request){try{return json(await readPublicCatalog(new URL(req.url).searchParams.get('fresh')==='1'))}catch(e){console.error(e);return json({error:'Catalog unavailable. Please try again.'},503)}}
