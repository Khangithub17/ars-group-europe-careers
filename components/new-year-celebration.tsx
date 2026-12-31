'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {X} from 'lucide-react';
import {isNewYearActive,newYearDisplayTime,NEW_YEAR_SESSION_KEY} from '../lib/new-year';

type Style=CSSProperties&Record<`--${string}`,string|number>;
const bursts=[
 {x:15,y:26,delay:0,hue:'#ffce67',travel:82,size:17},
 {x:84,y:23,delay:230,hue:'#81caff',travel:84,size:18},
 {x:35,y:14,delay:680,hue:'#ffdf96',travel:92,size:14},
 {x:68,y:15,delay:1080,hue:'#a5d9ff',travel:91,size:16},
 {x:11,y:66,delay:1500,hue:'#ffcb66',travel:41,size:15},
 {x:88,y:65,delay:1910,hue:'#91cfff',travel:42,size:16},
];
let shownInDocument=false;
function seen(){
 if(shownInDocument)return true;
 try{return sessionStorage.getItem(NEW_YEAR_SESSION_KEY)==='1'}catch{return false}
}
function remember(){
 shownInDocument=true;
 try{sessionStorage.setItem(NEW_YEAR_SESSION_KEY,'1')}catch{/* private storage may be disabled */}
}
function Fireworks(){
 return <div className="ny-fireworks" aria-hidden="true">
  {bursts.map((b,index)=>{
   const style:Style={'--x':b.x+'%','--y':b.y+'%','--delay':b.delay+'ms','--hue':b.hue,'--travel':b.travel+'vh'};
   return <div key={index} className="ny-burst" style={style}>
    <span className="ny-rocket"/>
    {Array.from({length:20},(_,i)=>{
     const inner=i>=14,angle=(i/(inner?6:14))*Math.PI*2+index*.37+(inner ? .24 : 0);
     const radius=b.size*(inner ? .52 : 1)*(i%3===0 ? .84 : 1);
     const spark:Style={'--dx':(Math.cos(angle)*radius).toFixed(2)+'vmin','--dy':(Math.sin(angle)*radius).toFixed(2)+'vmin','--spark-size':inner?'2px':i%3===0?'4px':'3px','--spark-color':i%4===0?'#fff1c3':b.hue,'--twist':(i*23)+'deg'};
     return <span key={i} className="ny-spark" style={spark}/>;
    })}
   </div>
  })}
 </div>
}
export default function NewYearCelebration(){
 const [visible,setVisible]=useState(false);
 const accepted=useRef(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const skip=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  function show(){
   if(accepted.current||document.visibilityState==='hidden'||!isNewYearActive()||seen())return;
   accepted.current=true;remember();setVisible(true);
  }
  show();
  document.addEventListener('visibilitychange',show);
  return ()=>document.removeEventListener('visibilitychange',show);
 },[]);
 useEffect(()=>{
  if(!visible)return;
  const node=dialog.current;
  const duration=newYearDisplayTime();
  if(!node||duration<=0){setVisible(false);return}
  const prior=document.activeElement instanceof HTMLElement?document.activeElement:null;
  // Native dialog keeps the background inert during the brief greeting.
  if(typeof node.showModal==='function'){
   if(!node.open)node.showModal();
  }else{
   node.setAttribute('open','');
  }
  skip.current?.focus({preventScroll:true});
  const deadline=Date.now()+duration;
  const timer=window.setTimeout(()=>setVisible(false),duration);
  const check=()=>{if(Date.now()>=deadline||!isNewYearActive())setVisible(false)};
  document.addEventListener('visibilitychange',check);
  window.addEventListener('focus',check);
  return ()=>{
   clearTimeout(timer);document.removeEventListener('visibilitychange',check);window.removeEventListener('focus',check);
   if(node.open&&typeof node.close==='function')node.close();else node.removeAttribute('open');
   if(prior?.isConnected&&prior!==document.body)prior.focus({preventScroll:true});
  };
 },[visible]);
 if(!visible)return null;
 return <dialog ref={dialog} className="ny-celebration" aria-labelledby="ny-title" aria-describedby="ny-message" onCancel={e=>{e.preventDefault();setVisible(false)}}>
  <div className="ny-scene">
   <Fireworks/>
   <button ref={skip} className="ny-skip" type="button" onClick={()=>setVisible(false)}>Skip greeting <X size={17} aria-hidden="true"/></button>
   <div className="ny-greeting">
    <div className="ny-shimmer" aria-hidden="true"/>
    <h1 id="ny-title" aria-label="Happy New Year 2027"><span>Happy New Year</span><strong>2027</strong></h1>
    <p id="ny-message">Wishing you all a year of new opportunities, great success and a brighter future.</p>
    <p className="ny-signature">— Team ARS Group Overseas</p>
   </div>
  </div>
 </dialog>
}
