// Limit file size so private D1 storage remains practical, and split each
// attachment below D1's individual SQLite BLOB/row limit.
export const MAX_RESUME_BYTES=3*1024*1024;
export const RESUME_CHUNK_BYTES=384*1024;
export const MAX_APPLY_BODY_BYTES=MAX_RESUME_BYTES+128*1024;
export type Resume={name:string;mime:string;bytes:Uint8Array};
export async function readApplyBody(req:Request):Promise<Record<string,unknown>>{
 const contentType=req.headers.get('content-type')||'';
 const length=Number(req.headers.get('content-length')||0);
 if(length>MAX_APPLY_BODY_BYTES)throw new Error('File is too large. Maximum CV size is 3 MB.');
 if(!req.body)throw new Error('No form data was received.');
 const reader=req.body.getReader(); const chunks:Uint8Array[]=[];let total=0;
 try{
  for(;;){const {value,done}=await reader.read();if(done)break;if(!value)continue;total+=value.byteLength;if(total>MAX_APPLY_BODY_BYTES){await reader.cancel();throw new Error('File is too large. Maximum CV size is 3 MB.')}chunks.push(value)}
 }finally{reader.releaseLock()}
 const payload=new Uint8Array(total);let cursor=0;for(const chunk of chunks){payload.set(chunk,cursor);cursor+=chunk.byteLength}
 const response=new Response(payload,{headers:{'Content-Type':contentType}});
 if(contentType.includes('multipart/form-data'))return Object.fromEntries(await response.formData());
 if(contentType.includes('application/json'))return await response.json() as Record<string,unknown>;
 throw new Error('Unsupported form format.');
}
export async function validateResume(value:unknown):Promise<Resume|undefined>{
 if(value==null||value===''||value instanceof File&&value.size===0&&!value.name)return undefined;
 if(!(value instanceof File))throw new Error('Choose a PDF or DOCX resume.');
 if(value.size<1||value.size>MAX_RESUME_BYTES)throw new Error('Resume must be between 1 byte and 3 MB.');
 const name=value.name.replace(/[^a-zA-Z0-9._() -]/g,'_').slice(-124)||'resume';
 const bytes=new Uint8Array(await value.arrayBuffer());
 const pdf=/\.pdf$/i.test(name)&&bytes.length>=5&&bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70&&bytes[4]===45;
 const docx=/\.docx$/i.test(name)&&bytes.length>=4&&bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4&&new TextDecoder().decode(bytes).includes('word/document.xml');
 if(!pdf&&!docx)throw new Error('Upload a valid PDF or Word (.docx) resume.');
 return {name,mime:pdf?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',bytes};
}
