import {readPublicCatalog} from '../../../lib/public-catalog';
import Portal from '../../../components/portal';
import {readCatalog} from '../../../lib/server';
import {notFound} from 'next/navigation';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{country:string}>}){const {country}=await params;try{const c=(await readCatalog()).countries.find(c=>c.id===country&&c.active);return {title:c?c.name+' Job Opportunities | A.R.S Group':'Europe Jobs | A.R.S Group',description:c?'Explore '+c.name+' job enquiries, local recruitment resources and application guidance.':'Browse European recruitment opportunities.'}}catch{return {title:'Europe Jobs | A.R.S Group'}}}
export default async function CountryJobs({params}:{params:Promise<{country:string}>}){const {country}=await params;const data=await readPublicCatalog();if(!data.countries.some(c=>c.id===country))return notFound();return <Portal section="jobs" initialCountry={country} initialData={data}/>}
