'use client';
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,Globe2,Pause,Play,BriefcaseBusiness} from 'lucide-react';
import type {Country} from '../lib/catalog';
import {flagCode} from './country-flag';
import shapes from '../lib/europe-map.json';
function EuropeMap({countries}:{countries:Country[]}){
 const active=new Set(countries.map(c=>flagCode(c.flag)));
 return <svg className="hero-map" viewBox="0 0 880 560" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of Europe, highlighting countries with listed recruitment opportunities"><defs><linearGradient id="europe-water" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#132f4b"/><stop offset="1" stopColor="#375f7c"/></linearGradient><clipPath id="europe-view"><rect width="880" height="560"/></clipPath></defs><rect width="880" height="560" fill="url(#europe-water)"/><g clipPath="url(#europe-view)" stroke="#d8e2e9" strokeWidth="1.1" strokeLinejoin="round" fillRule="evenodd">{shapes.map((c,i)=><path key={c.code+'-'+i} d={c.d} fill={active.has(c.code)?'#edb64b':'#9cabb7'} opacity={active.has(c.code)?1:.74}/>)}</g></svg>
}
export default function HeroCarousel({countries}:{countries:Country[]}){
 const [slide,setSlide]=useState(0),[paused,setPaused]=useState(false),[hover,setHover]=useState(false),[focused,setFocused]=useState(false),[reduced,setReduced]=useState(false);
 useEffect(()=>{const m=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(m.matches);update();m.addEventListener('change',update);return()=>m.removeEventListener('change',update)},[]);
 useEffect(()=>{if(paused||hover||focused||reduced)return;const timer=window.setInterval(()=>setSlide(v=>(v+1)%2),6500);return()=>window.clearInterval(timer)},[paused,hover,focused,reduced]);
 const cards=[{title:'Explore career destinations in Europe',description:'Highlighted countries have listed opportunities',icon:Globe2},{title:'Work beyond borders',description:'Explore your next opportunity in Europe',icon:BriefcaseBusiness}];const current=cards[slide];
 return <div className="hero-photo hero-carousel" role="region" aria-roledescription="carousel" aria-label="European recruitment highlights" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
 <div className={'hero-slide '+(slide===0?'active':'')} aria-hidden={slide!==0}><EuropeMap countries={countries}/></div>
 <div className={'hero-slide '+(slide===1?'active':'')} aria-hidden={slide!==1}><img src="/hero.webp" alt="Logistics professional in a distribution warehouse"/></div>
 <div className="carousel-controls"><button type="button" title="Previous image" aria-label="Previous image" onClick={()=>setSlide(v=>(v+1)%2)}><ChevronLeft size={19}/></button><div className="carousel-dots">{cards.map((c,i)=><button key={i} type="button" aria-label={'Show image '+(i+1)+': '+c.title} aria-pressed={slide===i} className={slide===i?'selected':''} onClick={()=>setSlide(i)}/>)}</div><button type="button" title="Next image" aria-label="Next image" onClick={()=>setSlide(v=>(v+1)%2)}><ChevronRight size={19}/></button>{!reduced&&<button type="button" title={paused?'Play carousel':'Pause carousel'} aria-label={paused?'Play carousel':'Pause carousel'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}</div>
 <div className="photo-caption"><div className="caption-icon"><current.icon size={25}/></div><div><b>{current.title}</b><small>{current.description}</small></div></div></div>
}
