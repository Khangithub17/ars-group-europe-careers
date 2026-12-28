import {readCatalog} from './server';
import type {Catalog} from './catalog';

const CACHE_MS=10000;
// Only published catalog data is cached, never enquiry or admin data.
// Isolate reuse is opportunistic; authoritative reads remain in D1.
let cached:{value:Catalog;expires:number}|undefined;
let pending:Promise<Catalog>|undefined;
let generation=0;
export function invalidatePublicCatalog(){generation++;cached=undefined;pending=undefined}
export async function readPublicCatalog(fresh=false):Promise<Catalog>{
 if(fresh)invalidatePublicCatalog();
 if(cached&&cached.expires>Date.now())return cached.value;
 if(pending)return pending;
 const version=generation;
 const read=(async()=>{
  const data=await readCatalog(),countries=data.countries.filter(c=>c.active);
  const value={...data,countries,jobs:data.jobs.filter(j=>j.active&&j.status!=='Closed'&&countries.some(c=>c.id===j.country)),agencies:data.agencies.filter(a=>a.active).sort((a,b)=>a.rank-b.rank)};
  if(generation===version)cached={value,expires:Date.now()+CACHE_MS};
  return value;
 })();
 pending=read;
 try{return await read}finally{if(pending===read)pending=undefined}
}
export async function publicCatalogForPage(){
 try{return await readPublicCatalog()}catch(e){console.error('Unable to load published catalog',e);return undefined}
}
