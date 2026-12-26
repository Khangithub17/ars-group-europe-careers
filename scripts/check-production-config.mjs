import {readFileSync} from 'node:fs';
const config=JSON.parse(readFileSync('dist/server/wrangler.json','utf8'));
const db=config.d1_databases?.find(x=>x.binding==='DB');
if(!db?.database_id||db.database_id==='00000000-0000-4000-8000-000000000000') throw Error('Set D1_DATABASE_ID to your own Cloudflare D1 database UUID and run npm run build again before deployment.');
