import {unzipSync,strFromU8} from 'fflate';
export const ATS_MAX_BYTES=5*1024*1024;
export const ATS_MAX_TEXT=60000;
const MAX_XML=8*1024*1024;
function decodeXml(s:string){return s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(all,entity:string)=>{if(entity.startsWith('#')){const n=entity[1].toLowerCase()==='x'?parseInt(entity.slice(2),16):parseInt(entity.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):''}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"} as Record<string,string>)[entity]||all})}
export function extractDocxText(bytes:Uint8Array){
 if(bytes.byteLength>ATS_MAX_BYTES)throw Error('File exceeds 5 MB.');
 let expanded=0;const files=unzipSync(bytes,{filter:file=>{const wanted=/^word\/(?:document|header\d+|footer\d+)\.xml$/.test(file.name);if(wanted){expanded+=file.originalSize;if(expanded>MAX_XML)throw Error('Document is too complex to process safely.');}return wanted}});
 if(!files['word/document.xml'])throw Error('This file does not contain a readable Word document.');
 const paragraphs:string[]=[];for(const name of ['word/document.xml',...Object.keys(files).filter(k=>k!=='word/document.xml')]){const xml=strFromU8(files[name]);for(const p of xml.matchAll(/<(?:\w+:)?p(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?p>/g)){let line='';for(const t of p[1].matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>|<(?:\w+:)?(?:tab|br)\b[^>]*\/>/g))line+=t[1]===undefined?' ':decodeXml(t[1]);if(line.trim())paragraphs.push(line.trim())}}
 return paragraphs.join('\n').slice(0,ATS_MAX_TEXT);
}
export async function extractPdfText(bytes:Uint8Array,pdfjs:typeof import('pdfjs-dist')){
 if(bytes.byteLength>ATS_MAX_BYTES)throw Error('File exceeds 5 MB.');
 const doc=pdfjs.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true,stopAtErrors:true});
 try{const pdf=await doc.promise;if(pdf.numPages>15)throw Error('Please use a resume of 15 pages or fewer.');const pages:string[]=[];for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();let line='',prevY:number|undefined;const lines:string[]=[];for(const item of content.items){if(!('str' in item))continue;const y=item.transform[5];if(prevY!==undefined&&Math.abs(y-prevY)>3&&line.trim()){lines.push(line.trim());line=''}line+=(line?' ':'')+item.str;if(item.hasEOL){lines.push(line.trim());line=''}prevY=y}if(line.trim())lines.push(line.trim());pages.push(lines.join('\n'));page.cleanup()}return pages.join('\n\n').slice(0,ATS_MAX_TEXT)}finally{await doc.destroy()}
}
