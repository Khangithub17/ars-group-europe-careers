import {publicCatalogForPage} from '../../lib/public-catalog';
import Portal from '../../components/public-portal';
export const metadata={title:'Europe Jobs | ARS Group Overseas',description:'Browse job enquiries across European destinations and explore requirements, opportunities and recruitment guidance.'};
export const dynamic="force-dynamic";
export default async function EuropeJobs(){return <Portal section="jobs" initialData={await publicCatalogForPage()}/>}
