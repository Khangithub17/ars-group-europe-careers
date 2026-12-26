import {publicCatalogForPage} from '../../lib/public-catalog';
import Portal from '../../components/portal';
export const metadata={title:'Europe Jobs | A.R.S Group',description:'Browse job enquiries across European destinations and explore requirements, opportunities and recruitment guidance.'};
export const dynamic="force-dynamic";
export default async function EuropeJobs(){return <Portal section="jobs" initialData={await publicCatalogForPage()}/>}
