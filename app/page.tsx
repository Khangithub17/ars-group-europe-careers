import {publicCatalogForPage} from '../lib/public-catalog';
import Portal from '../components/public-portal';
export const dynamic="force-dynamic";
export default async function Home(){return <Portal section="home" initialData={await publicCatalogForPage()}/>}
