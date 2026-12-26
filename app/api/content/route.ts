import {json} from '../../../lib/server';
import {readPublicCatalog} from '../../../lib/public-catalog';
export const dynamic='force-dynamic';
export async function GET(){try{return json(await readPublicCatalog())}catch(e){console.error(e);return json({error:'Catalog unavailable. Please try again.'},503)}}
