export type Country={id:string;name:string;flag:string;region:string;summary:string;active:boolean};
export type Job={id:string;title:string;country:string;category:string;location:string;salary:string;experience:string;contract:string;description:string;requirements:string;benefits:string;status:string;source:string;deadline:string;active:boolean};
export type Agency={id:string;name:string;countries:string;specialty:string;description:string;website:string;contact:string;verification:string;active:boolean;rank:number};
export type Settings={heroTitle:string;heroSubtitle:string;phone:string;email:string;address:string;secondaryAddress:string;notice:string;consultationText:string;aboutTitle:string;aboutIntro:string;aboutServices:string;feeNotice:string;termsBody:string;futureTitle:string;futureDescription:string};
export type Catalog={countries:Country[];jobs:Job[];agencies:Agency[];settings:Settings};
import catalogSeed from './catalog-seed.json';
export const initialCatalog:Catalog=catalogSeed;
export const categories=['Warehouse & Logistics','Delivery & Transport','Skilled Trades','Construction','Manufacturing','Hospitality','Engineering','Healthcare','Other'];
export const inquiryStatuses=['New','Contacted','Under review','Interview','Closed'];
