import {readPublicCatalog} from '../../../lib/public-catalog';
import Portal from '../../../components/public-portal';
import {readCatalog} from '../../../lib/server';
import {notFound} from 'next/navigation';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{country:string}>}){const {country}=await params;try{const c=(await readCatalog()).countries.find(c=>c.id===country&&c.active);return {title:c?c.name+' Job Opportunities | ARS Group Overseas':'Europe Jobs | ARS Group Overseas',description:c?'Explore '+c.name+' job enquiries, local recruitment resources and application guidance.':'Browse European recruitment opportunities.'}}catch{return {title:'Europe Jobs | ARS Group Overseas'}}}
export default async function CountryJobs({params}:{params:Promise<{country:string}>}){const {country}=await params;const data=await readPublicCatalog();if(!data.countries.some(c=>c.id===country))return notFound();return <Portal section="jobs" initialCountry={country} initialData={data}/>}
