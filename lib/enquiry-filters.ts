// Shared filtering rules for the admin enquiry list and paginated CSV export.
// Job titles are taken from the saved application snapshot, not the candidate's message.
export type EnquiryFilter={query?:string;type?:string;role?:string;country?:string;status?:string;resume?:string;from?:string;until?:string};
export type JobChoice={id:string;title:string};
export type CountryChoice={id:string;name:string};
export type RolePair={job:string;title:string};
export type EnquiryGroup=RolePair&{country:string;countryName:string;count:number};
export type FilterOption={value:string;label:string;count:number};
export type FilterOptions={roles:FilterOption[];countries:FilterOption[]};
export type FilterValues={role:string;country:string;status:string;resume:string;type:string;period:string;start:string;end:string};
export const defaultFilters:FilterValues={role:'',country:'',status:'',resume:'',type:'all',period:'all',start:'',end:''};
export const noRole='__no_specific_role';
export const noCountry='__any_country';
export const jobExpr="coalesce(trim(cast(json_extract(data,'$.job') as text)),'')";
export const titleExpr="coalesce(trim(cast(json_extract(data,'$.jobTitle') as text)),'')";
export const countryExpr="coalesce(trim(cast(json_extract(data,'$.country') as text)),'')";
const enquiryTypes=['Job enquiry','Future opportunities','Consultation','Country interest','with-resume'];
const genericTitle=/^(general enquiry|consultation|country interest|future opportunities|open to any job|not specified)$/i;
const aliases:[RegExp,string][]=[
 [/^(?:delivery(?: (?:worker|driver|rider|staff|personnel))?|courier(?: driver)?)s?$/i,'Delivery'],
 [/^(?:carpenter|carpentry worker|carpentry technician)s?$/i,'Carpenter'],
 [/^(?:electrician|electrical technician)s?$/i,'Electrician'],
 [/^(?:(?:mig ?\/? ?tig|mig|tig|arc) )?welders?$/i,'Welder'],
 [/^(?:mason|bricklayer|brick mason)s?(?: - construction)?$/i,'Mason'],
 [/^warehouse(?: (?:worker|assistant|staff|operative|associate|operator))?s?$/i,'Warehouse'],
 [/^(?:hotel )?housekeeping(?: (?:staff|worker|attendant))?s?$/i,'Housekeeping'],
 [/^assistant bartenders?(?: - beach bar)?$/i,'Assistant Bartender'],
 [/^assistant cooks?(?: - breakfast buffet)?$/i,'Assistant Cook'],
];
export function normalizeRole(title:string):{value:string;label:string}{
 const label=title.trim().replace(/[–—−]/g,'-').replace(/\s+/g,' ')
  .replace(/\s*[-,(]\s*\d+\s+(?:vacanc(?:y|ies)|openings?|positions?)(?:\))?\s*$/i,'')
  .replace(/\s*\((?:high demand|urgent|urgent hiring|immediate start)\)\s*$/i,'').trim();
 const role=aliases.find(([pattern])=>pattern.test(label))?.[1]||label;
 return role?{value:'role:'+role.toLowerCase(),label:role}:{value:noRole,label:'No specific job role'};
}
export function applicationRole(pair:RolePair,jobs:ReadonlyMap<string,string>){
 // Never reassign a historical application when an existing listing gets renamed.
 const title=pair.title&&!genericTitle.test(pair.title)?pair.title:jobs.get(pair.job)||'';
 if(title)return normalizeRole(title);
 return {value:noRole,label:'No specific job role'};
}
export function makeFilterOptions(jobs:JobChoice[],countries:CountryChoice[],groups:EnquiryGroup[]):FilterOptions{
 const jobMap=new Map(jobs.map(j=>[j.id,j.title]));
 const roleMap=new Map<string,FilterOption>(),countryMap=new Map<string,FilterOption>();
 const add=(map:Map<string,FilterOption>,value:string,label:string,count:number)=>{
  const previous=map.get(value);
  if(previous)previous.count+=count;else map.set(value,{value,label,count});
 };
 for(const j of jobs){const role=normalizeRole(j.title);add(roleMap,role.value,role.label,0)}
 add(roleMap,noRole,'No specific job role',0);
 for(const c of countries)add(countryMap,c.id,c.name,0);
 add(countryMap,noCountry,'Any / not specified',0);
 for(const g of groups){
  const role=applicationRole(g,jobMap);
  add(roleMap,role.value,role.label,Number(g.count)||0);
  add(countryMap,g.country||noCountry,g.country?(g.countryName||g.country):'Any / not specified',Number(g.count)||0);
 }
 const sorted=(map:Map<string,FilterOption>,last:string)=>[...map.values()].sort((a,b)=>(a.value===last?1:0)-(b.value===last?1:0)||a.label.localeCompare(b.label));
 return {roles:sorted(roleMap,noRole),countries:sorted(countryMap,noCountry)};
}
export function pairsForRole(role:string,pairs:RolePair[],jobs:JobChoice[]){
 const jobMap=new Map(jobs.map(j=>[j.id,j.title]));
 return pairs.filter(pair=>applicationRole(pair,jobMap).value===role).map(pair=>[pair.job,pair.title]);
}
export function buildEnquiryWhere(filter:EnquiryFilter,rolePairs:string[][]=[]){
 const conditions:string[]=[],bindings:string[]=[];
 const query=filter.query?.trim().slice(0,160)||'';
 if(query){conditions.push("instr(lower(id || ' ' || status || ' ' || created_at || ' ' || notification_status || ' ' || data),lower(?))>0");bindings.push(query)}
 if(filter.type==='with-resume')conditions.push("coalesce(json_extract(data,'$.resumeName'),'')<>''");
 else if(filter.type&&enquiryTypes.includes(filter.type)){conditions.push("json_extract(data,'$.type')=?");bindings.push(filter.type)}
 if(filter.role){
  // Bind one JSON array instead of many parameters (D1 has a parameter limit).
  // An empty list intentionally matches zero records, not all of them.
  conditions.push("("+jobExpr+","+titleExpr+") IN (SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?))");bindings.push(JSON.stringify(rolePairs));
 }
 if(filter.country){conditions.push(countryExpr+'=?');bindings.push(filter.country===noCountry?'':filter.country)}
 if(filter.status){conditions.push('status=?');bindings.push(filter.status)}
 if(filter.resume==='yes')conditions.push("coalesce(trim(cast(json_extract(data,'$.resumeName') as text)),'')<>''");
 if(filter.resume==='no')conditions.push("coalesce(trim(cast(json_extract(data,'$.resumeName') as text)),'')=''");
 if(filter.from){conditions.push('created_at>=?');bindings.push(filter.from)}
 if(filter.until){conditions.push('created_at<?');bindings.push(filter.until)}
 return {conditions,bindings};
}
export function parseEnquiryFilter(params:URLSearchParams,statuses:string[]):EnquiryFilter{
 const read=(key:string,max=300)=>{const value=params.get(key)||'';if(value.length>max)throw Error('Invalid '+key+' filter.');return value};
 const query=read('q',160),type=read('type',50)||'all',role=read('role',5100),country=read('country',200),status=read('status',50),resume=read('resume',10),from=read('from',30),until=read('until',30);
 if(type!=='all'&&!enquiryTypes.includes(type))throw Error('Invalid enquiry type.');
 if(role&&role!==noRole&&!role.startsWith('role:'))throw Error('Invalid job role.');
 if(status&&!statuses.includes(status))throw Error('Invalid status.');
 if(resume&&!['yes','no'].includes(resume))throw Error('Invalid resume filter.');
 const validDate=(x:string)=>!x||(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x);
 if(!validDate(from)||!validDate(until)||(from&&until&&from>=until))throw Error('Invalid date range.');
 return {query,type,role,country,status,resume,from,until};
}
// Dates are calendar days in the admin's browser timezone, converted to UTC for D1.
const localDate=(value:string)=>{const [y,m,d]=value.split('-').map(Number);return new Date(y,m-1,d)};
const dayString=(date:Date)=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
export function datePreset(period:string,now=new Date()){
 if(period==='all'||period==='custom')return {start:'',end:''};
 const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 start.setDate(start.getDate()-(period==='7'?6:period==='30'?29:0));
 return {start:dayString(start),end:dayString(now)};
}
export function dateRangeValid(values:FilterValues){return !values.start||!values.end||values.start<=values.end}
export function enquiryParams(query:string,values:FilterValues){
 const params=new URLSearchParams({q:query.trim().slice(0,160),type:values.type});
 for(const key of ['role','country','status','resume'] as const)if(values[key])params.set(key,values[key]);
 if(values.period!=='all'){
  if(values.start)params.set('from',localDate(values.start).toISOString());
  if(values.end){const end=localDate(values.end);end.setDate(end.getDate()+1);params.set('until',end.toISOString())}
 }
 return params;
}
