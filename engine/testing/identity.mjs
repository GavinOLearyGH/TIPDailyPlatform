import {readFile,readdir} from 'node:fs/promises';
import * as C from '../../vendor/tipcore-course/course/1.0.0/index.mjs';
const root=new URL('../releases/0.1.0/',import.meta.url);
export async function verifyEngine(){
 const m=C.parseContractJSON(await readFile(new URL('manifest.json',root),'utf8'));
 const fileNames=(await readdir(root,{recursive:true})).filter(x=>x.endsWith('.mjs')).sort();
 if(!C.same(fileNames,Object.keys(m.files).sort()))throw Error('Independent engine inventory mismatch');
 for(const [path,digest] of Object.entries(m.files)){
  const bytes=new Uint8Array(await readFile(new URL(path,root)));
  if(await C.sha256Bytes(bytes)!==digest)throw Error('Independent engine source mismatch '+path);
 }
 const {artifactSha256,...content}=m;
 if(await C.digestJSON(content)!==artifactSha256)throw Error('Independent engine build digest mismatch');
 return C.frozenJSON({buildId:m.buildId,artifactSha256});
}
