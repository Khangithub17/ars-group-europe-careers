'use client';
import {useState,type FormEvent} from 'react';
import {Eye,EyeOff,LockKeyhole} from 'lucide-react';

export function PasswordField({label,value,onChange,autoComplete,minLength,maxLength=256}:{label:string;value:string;onChange:(value:string)=>void;autoComplete:'current-password'|'new-password';minLength?:number;maxLength?:number}){
 const [visible,setVisible]=useState(false);
 return <label>{label}<span style={{position:'relative',display:'block',width:'100%'}}>
  <input type={visible?'text':'password'} value={value} onChange={e=>onChange(e.target.value)} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} placeholder={label} required minLength={minLength} maxLength={maxLength} style={{width:'100%',paddingRight:48}}/>
  <button type="button" aria-label={(visible?'Hide ':'Show ')+label.toLowerCase()} title={visible?'Hide password':'Show password'} aria-pressed={visible} onClick={()=>setVisible(v=>!v)} style={{position:'absolute',right:3,top:'50%',transform:'translateY(-50%)',display:'grid',placeItems:'center',width:42,height:42,borderRadius:7,background:'transparent',color:'#52667a',padding:0}}>
   {visible?<EyeOff size={20} aria-hidden="true"/>:<Eye size={20} aria-hidden="true"/>}
  </button>
 </span></label>
}

export default function AdminPassword({onChanged,onExpired,hasUnsavedChanges}:{onChanged:()=>void;onExpired:()=>void;hasUnsavedChanges:boolean}){
 const [current,setCurrent]=useState(''),[next,setNext]=useState(''),[confirmation,setConfirmation]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){
  e.preventDefault();if(busy)return;
  setError('');
  if(next!==confirmation){setError('New passwords do not match.');return}
  if(next===current){setError('Choose a different password.');return}
  if(hasUnsavedChanges){setError('Please save your unsaved website changes before changing your password.');return}
  setBusy(true);
  try{
   const response=await fetch('/api/admin/password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({currentPassword:current,newPassword:next,confirmPassword:confirmation})});
   const data=await response.json();
   if(response.status===401||response.status===409){onExpired();return}
   if(!response.ok||!data.ok)throw Error(data.error||'Unable to change password.');
   setCurrent('');setNext('');setConfirmation('');onChanged();
  }catch(err){setError(err instanceof Error?err.message:'Unable to change password. Please try again.')}
  finally{setBusy(false)}
 }
 return <section className="admin-panel" style={{maxWidth:620}}>
  <h2><LockKeyhole size={20} style={{verticalAlign:'middle',marginRight:8}}/>Change password</h2>
  <p className="muted">Use a strong, unique password of at least 12 characters. Changing your password signs you out on all devices.</p>
  <form className="form settings-form" onSubmit={submit} style={{marginTop:20}}>
   <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password"/>
   <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" minLength={12} maxLength={128}/>
   <PasswordField label="Confirm new password" value={confirmation} onChange={setConfirmation} autoComplete="new-password" minLength={12} maxLength={128}/>
   {error&&<div className="error" role="alert">{error}</div>}
   <button className="btn primary" disabled={busy}>{busy?'Updating password…':'Change password'}</button>
  </form>
 </section>
}
