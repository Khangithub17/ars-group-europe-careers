'use client';
import {Search,FilterX} from 'lucide-react';
import {inquiryStatuses} from '../lib/catalog';
import {datePreset,dateRangeValid,defaultFilters,type FilterValues,type FilterOptions} from '../lib/enquiry-filters';

type Props={query:string;values:FilterValues;options:FilterOptions|null;optionsLoading:boolean;optionsError:string;disabled:boolean;total:number;loading:boolean;ready:boolean;onQuery:(value:string)=>void;onChange:(values:FilterValues)=>void;onReset:()=>void};
export default function AdminEnquiryFilters({query,values,options,optionsLoading,optionsError,disabled,total,loading,ready,onQuery,onChange,onReset}:Props){
 const change=(key:keyof FilterValues,value:string)=>onChange({...values,[key]:value});
 const rangeValid=dateRangeValid(values);
 const active=Boolean(query.trim()||Object.keys(defaultFilters).some(key=>values[key as keyof FilterValues]!==defaultFilters[key as keyof FilterValues]));
 return <section className="enquiry-filters" aria-label="Enquiry filters">
  <div className="enquiry-filters-head"><div><h2>Filter enquiries</h2><p>Find candidates by job role, country, status or received date.</p></div><button type="button" className="btn outline" disabled={disabled||!active} onClick={onReset}><FilterX size={17}/> Clear filters</button></div>
  <div className="enquiry-filter-grid">
   <label className="enquiry-filter-search">Search<div className="filter-input"><Search size={18}/><input aria-label="Search enquiries" value={query} maxLength={160} disabled={disabled} onChange={e=>onQuery(e.target.value)} placeholder="Candidate, email, phone or job"/></div></label>
   <label>Job role<div className="filter-input"><select aria-label="Job role" value={values.role} disabled={disabled||!options} onChange={e=>change('role',e.target.value)}><option value="">All job roles</option>{values.role&&options&&!options.roles.some(r=>r.value===values.role)&&<option value={values.role}>{values.role.replace(/^role:/,'')} (0)</option>}{options?.roles.map(r=><option value={r.value} key={r.value}>{r.label} ({r.count})</option>)}</select></div></label>
   <label>Country<div className="filter-input"><select aria-label="Country" value={values.country} disabled={disabled||!options} onChange={e=>change('country',e.target.value)}><option value="">All countries</option>{values.country&&options&&!options.countries.some(c=>c.value===values.country)&&<option value={values.country}>{values.country}</option>}{options?.countries.map(c=><option value={c.value} key={c.value}>{c.label}</option>)}</select></div></label>
   <label>Status<div className="filter-input"><select aria-label="Application status" value={values.status} disabled={disabled} onChange={e=>change('status',e.target.value)}><option value="">All statuses</option>{inquiryStatuses.map(status=><option key={status}>{status}</option>)}</select></div></label>
   <label>Enquiry type<div className="filter-input"><select aria-label="Enquiry type" value={values.type} disabled={disabled} onChange={e=>change('type',e.target.value)}><option value="all">All enquiries</option><option value="Job enquiry">Job applications</option><option value="Future opportunities">Future CV pool</option><option value="Consultation">Consultations</option><option value="Country interest">Country interests</option></select></div></label>
   <label>Resume<div className="filter-input"><select aria-label="Resume uploaded" value={values.resume} disabled={disabled} onChange={e=>change('resume',e.target.value)}><option value="">All resumes</option><option value="yes">CV uploaded</option><option value="no">No CV uploaded</option></select></div></label>
   <label>Date received<div className="filter-input"><select aria-label="Date received" value={values.period} disabled={disabled} onChange={e=>{const period=e.target.value;onChange({...values,period,...(period==='custom'?{start:values.start,end:values.end}:datePreset(period))})}}><option value="all">All dates</option><option value="today">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="custom">Custom range</option></select></div></label>
   {values.period==='custom'&&<><label>From date<div className="filter-input"><input type="date" aria-label="From date" value={values.start} disabled={disabled} onChange={e=>change('start',e.target.value)}/></div></label><label>To date<div className="filter-input"><input type="date" aria-label="To date" value={values.end} disabled={disabled} onChange={e=>change('end',e.target.value)}/></div></label></>}
  </div>
  {!rangeValid&&<p role="alert" className="error">The end date must be on or after the start date.</p>}
  {optionsError&&<p className="error" role="alert">{optionsError} Use Refresh enquiries to retry.</p>}
  <div className="enquiry-filter-summary">
   <div aria-live="polite" role="status"><strong>{!rangeValid?'Choose a valid date range':loading?'Loading matches…':!ready?'Matches unavailable':total.toLocaleString()+' '+(total===1?'matching enquiry':'matching enquiries')}</strong>{active&&ready&&!loading&&<span className="pill gray">Filters applied</span>}</div>
   <small>{optionsLoading?'Updating role choices…':'Role counts show all enquiries. Matching count reflects selected filters.'}</small>
  </div>
 </section>
}
