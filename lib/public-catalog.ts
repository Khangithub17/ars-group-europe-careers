import {readCatalog} from './server';

export async function readPublicCatalog(){
 const data=await readCatalog();
 const countries=data.countries.filter(c=>c.active);
 return {...data,countries,jobs:data.jobs.filter(j=>j.active&&j.status!=='Closed'&&countries.some(c=>c.id===j.country)),agencies:data.agencies.filter(a=>a.active).sort((a,b)=>a.rank-b.rank)};
}
export async function publicCatalogForPage(){
 try{return await readPublicCatalog()}catch(e){console.error('Unable to load published catalog',e);return undefined}
}
