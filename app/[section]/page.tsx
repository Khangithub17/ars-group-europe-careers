import {publicCatalogForPage} from '../../lib/public-catalog';
export const dynamic='force-dynamic';
import Portal from '../../components/public-portal';
import Admin from '../../components/admin';
import {notFound} from 'next/navigation';
export default async function Section({params}:{params:Promise<{section:string}>}){const {section}=await params;if(section==='admin')return <Admin/>;if(!['jobs','agencies','about','contact','privacy','track','terms','ats-checker'].includes(section))return notFound();return <Portal section={section} initialData={await publicCatalogForPage()}/>}
