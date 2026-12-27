import {Globe2} from 'lucide-react';
export function flagCode(value?:string){
 const letters=Array.from(value||'');if(letters.length!==2||letters.some(c=>{const n=c.codePointAt(0)!;return n<0x1f1e6||n>0x1f1ff}))return '';
 return letters.map(c=>String.fromCharCode(c.codePointAt(0)!-0x1f1e6+97)).join('');
}
export default function CountryFlag({flag,className=''}:{flag?:string;className?:string}){const code=flagCode(flag);return code?<span className={'country-flag-image fi fi-'+code+' '+className} aria-hidden="true"/>:<Globe2 className={'country-flag-fallback '+className} aria-hidden="true" size={21}/>}
