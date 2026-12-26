import {publicCatalogForPage} from '../../lib/public-catalog';
import Portal from '../../components/portal';
export const metadata={title:'Recruitment Agency Directory | A.R.S Group',description:'Explore recruitment agencies by European destination, industry and verification status.'};
export const dynamic="force-dynamic";
export default async function Agencies(){return <Portal section="agencies" initialData={await publicCatalogForPage()}/>}
