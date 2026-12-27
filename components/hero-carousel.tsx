'use client';
import {useEffect,useState} from 'react';
import {BriefcaseBusiness} from 'lucide-react';
import type {Country} from '../lib/catalog';
import {flagCode} from './country-flag';
import shapes from '../lib/europe-map.json';

// Natural Earth shapes use projected coordinates. Leader lines keep the smaller
// recruitment destinations legible without moving their geographic locations.
const destinationLabels = [
 {code:'sk',name:'Slovakia',x:488,y:295,align:'middle',anchor:[489,320]},
 {code:'si',name:'Slovenia',x:407,y:343,align:'end',anchor:[443,360]},
 {code:'hr',name:'Croatia',x:410,y:368,align:'end',anchor:[456,371]},
 {code:'ba',name:'Bosnia & Herzegovina',x:405,y:392,align:'end',anchor:[471,391]},
 {code:'me',name:'Montenegro',x:435,y:423,align:'end',anchor:[492,414]},
 {code:'al',name:'Albania',x:461,y:453,align:'end',anchor:[503,440]},
 {code:'mk',name:'North Macedonia',x:558,y:446,align:'start',anchor:[522,430]},
 {code:'gr',name:'Greece',x:543,y:487,align:'middle',anchor:[530,467]},
 {code:'bg',name:'Bulgaria',x:563,y:403,align:'middle'},
 {code:'ro',name:'Romania',x:554,y:359,align:'middle'},
] as const;
const contextLabels=[
 {code:'gb',name:'UK',x:272,y:234},
 {code:'fr',name:'France',x:293,y:327},
 {code:'es',name:'Spain',x:221,y:423},
 {code:'de',name:'Germany',x:393,y:276},
 {code:'pl',name:'Poland',x:479,y:258},
 {code:'ua',name:'Ukraine',x:621,y:310},
 {code:'it',name:'Italy',x:410,y:458},
 {code:'se',name:'Sweden',x:458,y:181},
 {code:'by',name:'Belarus',x:569,y:222},
 {code:'tr',name:'Türkiye',x:637,y:486},
] as const;
const destinationColors:Record<string,string>={sk:'#fbd064',si:'#70d6bb',hr:'#fb9981',ba:'#b7a1f6',me:'#f5d664',al:'#f58ac1',mk:'#88d3f3',gr:'#88d8a4',bg:'#e9b1ed',ro:'#f6b65d'};
const otherColors=['#f4bb67','#91d8b0','#c6b0ef','#87d6f4','#f6a4a9'];
function destinationColor(code:string){return destinationColors[code]||otherColors[Array.from(code).reduce((n,c)=>n+c.charCodeAt(0),0)%otherColors.length]}
function EuropeMap({countries}:{countries:Country[]}){
 const active=new Set(countries.map(c=>flagCode(c.flag)));
 return <svg className="hero-map" viewBox="165 145 530 375" preserveAspectRatio="xMidYMid meet" role="img" aria-label={'European recruitment map. Countries with listed opportunities: '+countries.map(c=>c.name).join(', ')}><defs><linearGradient id="europe-water" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#12344f"/><stop offset="1" stopColor="#2c6080"/></linearGradient><clipPath id="europe-view"><rect x="165" y="145" width="530" height="375"/></clipPath></defs>
 <rect x="165" y="145" width="530" height="375" fill="url(#europe-water)"/>
 <g clipPath="url(#europe-view)" stroke="#aebfcb" strokeWidth=".85" strokeLinejoin="round" fillRule="evenodd">{shapes.map((c,i)=><path key={c.code+'-'+i} d={c.d} fill={active.has(c.code)?destinationColor(c.code):'#738ea0'} opacity={active.has(c.code)?1:.72} stroke={active.has(c.code)?'#f9f6e8':'#aebfcb'} strokeWidth={active.has(c.code)?1.45:.85}/>)}</g>
 <g aria-hidden="true">{contextLabels.map(l=><text key={l.code} className={'map-country-name context-name'+(active.has(l.code)?' map-active-name':'')} x={l.x} y={l.y} textAnchor="middle">{l.name}</text>)}</g>
 <g aria-hidden="true">{destinationLabels.map(l=>{const highlighted=active.has(l.code);const ax='anchor' in l?l.anchor:null;const endX=l.align==='end'?l.x+4:l.align==='start'?l.x-4:l.x;const endY=l.y+(l.align==='middle'?(ax&&l.y>ax[1]?-12:4):-4);
 return <g key={l.code} data-country-label={l.code}>{ax&&<><path d={`M${ax[0]} ${ax[1]} L${endX} ${endY}`} fill="none" stroke="#102b41" strokeWidth="3" opacity=".9" strokeLinecap="round"/><path d={`M${ax[0]} ${ax[1]} L${endX} ${endY}`} fill="none" stroke={highlighted?'#fff7dd':'#c4d3de'} strokeWidth="1.2" strokeLinecap="round"/><circle cx={ax[0]} cy={ax[1]} r="2.5" fill={highlighted?destinationColor(l.code):'#c4d3de'} stroke="#14334e" strokeWidth=".8"/></>}
 <text x={l.x} y={l.y} textAnchor={l.align} className={'map-country-name'+(highlighted?' map-active-name':'')}>{l.name}</text></g>})}</g>
 </svg>
}
export default function HeroCarousel({countries}:{countries:Country[]}){
 const [slide,setSlide]=useState(0),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(false);
 useEffect(()=>{const m=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(m.matches);update();m.addEventListener('change',update);return()=>m.removeEventListener('change',update)},[]);
 useEffect(()=>{if(paused||reduced)return;const timer=window.setInterval(()=>setSlide(v=>(v+1)%2),5000);return()=>window.clearInterval(timer)},[paused,reduced]);
 return <div className="hero-photo hero-carousel" role="region" aria-roledescription="carousel" aria-label="European recruitment highlights">
 <div className={'hero-slide hero-map-slide '+(slide===0?'active':'')} aria-hidden={slide!==0}><EuropeMap countries={countries}/><div className="hero-map-legend"><span className="map-color-key" aria-hidden="true"/>Coloured countries have listed opportunities</div></div>
 <div className={'hero-slide '+(slide===1?'active':'')} aria-hidden={slide!==1}><img src="/hero.webp" alt="Logistics professional in a distribution warehouse"/><div className="photo-caption"><div className="caption-icon"><BriefcaseBusiness size={25}/></div><div><b>Work beyond borders</b><small>Explore your next opportunity in Europe</small></div></div></div>
 {!reduced&&<button type="button" className="carousel-accessibility-pause" onClick={()=>setPaused(v=>!v)}>{paused?'Resume automatic slideshow':'Pause automatic slideshow'}</button>}
 </div>
}
