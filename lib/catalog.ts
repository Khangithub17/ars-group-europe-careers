export type Country={id:string;name:string;flag:string;region:string;summary:string;active:boolean};
export type Job={id:string;title:string;country:string;category:string;location:string;salary:string;experience:string;contract:string;description:string;requirements:string;benefits:string;status:string;source:string;deadline:string;active:boolean};
export type Agency={id:string;name:string;countries:string;specialty:string;description:string;website:string;contact:string;verification:string;active:boolean;rank:number};
export type Settings={heroTitle:string;heroSubtitle:string;phone:string;email:string;address:string;secondaryAddress:string;notice:string;consultationText:string;aboutTitle:string;aboutIntro:string;aboutServices:string;feeNotice:string;termsBody:string;futureTitle:string;futureDescription:string;contactTitle:string;contactIntro:string;contactCardTitle:string;contactCardText:string;primaryOfficeLabel:string;secondaryOfficeLabel:string;contactConsultationTitle:string;contactConsultationText:string;contactConsultationButton:string;whatsappMessage:string;whatsappChannelUrl:string;whatsappChannelTitle:string;whatsappChannelDescription:string;whatsappChannelButton:string};
export type Catalog={countries:Country[];jobs:Job[];agencies:Agency[];settings:Settings};
import catalogSeed from './catalog-seed.json';
export const initialCatalog:Catalog=catalogSeed;
export const categories=['Warehouse & Logistics','Delivery & Transport','Skilled Trades','Construction','Manufacturing','Hospitality','Engineering','Healthcare','Other'];
export const inquiryStatuses=['New','Contacted','Under review','Interview','Closed'];

// Keep legacy saved catalog content consistent with the new brand without touching candidate records.
export function brandText(value:string){return value.replace(/\b(?:A\.R\.S|ARS)\s+GROUP(?:\s+OVERSEAS)?\b/gi,m=>m===m.toUpperCase()?'ARS GROUP OVERSEAS':'ARS Group Overseas')}
export function normalizeCatalogBrand(data:Catalog):Catalog{
 const settings={...data.settings};
 for(const key of Object.keys(settings) as (keyof Settings)[]){if(!['email','phone','whatsappChannelUrl'].includes(key))settings[key]=brandText(settings[key]);}
 return {...data,settings,countries:data.countries.map(c=>({...c,summary:brandText(c.summary)})),jobs:data.jobs.map(j=>({...j,title:brandText(j.title),description:brandText(j.description),requirements:brandText(j.requirements),benefits:brandText(j.benefits)})),agencies:data.agencies.map(a=>({...a,description:brandText(a.description)}))};
}
// A blank channel URL intentionally hides the channel everywhere.
export function validWhatsAppChannel(value:string){return /^https:\/\/(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9]+\/?$/.test(value)}
export function whatsappEnquiryMessage(body:string){return 'Hello ARS GROUP OVERSEAS team! 👋\n\n'+body.trim()}
