import {readFile} from 'node:fs/promises';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {createCatalog} from './catalog.mjs';
const root=new URL('../vendor/tipcore-course/course/1.0.0/fixtures/',import.meta.url);
export async function loadFixtures(){
 const read=async n=>C.parseContractJSON(await readFile(new URL(n+'.json',root),'utf8'));
 const [a,a2,b,b2,b3,ca,ca2,cb,sa,sa2,sb,trust,pPublic,pPrivate,pHybrid,pEvent]=await Promise.all(['course-a-1.0.0','course-a-1.1.0','course-b-1.0.0','course-b-1.1.0','course-b-1.2.0','context-a','context-a-revised','context-b','conditions-a','conditions-a-revised','conditions-b','trusted-identities','policy-public','policy-private','policy-hybrid','policy-event-specific'].map(read));
 const pkgs=[a,a2,b,b2,b3],descriptorBytes=new Map();
 for(const p of pkgs)for(const art of p.manifest.artifacts)if(!descriptorBytes.has(art.path))descriptorBytes.set(art.path,new Uint8Array(await readFile(new URL(art.path,root))));
 const engineBytes=new Uint8Array(await readFile(new URL('descriptors/engine-reference.txt',root)));
 if(await C.sha256Bytes(engineBytes)!==trust.engine.artifactSha256)throw Error('Fixture descriptor digest mismatch');
 const catalog=await createCatalog({current:[a2,b3],history:[a,b,b2],trust,descriptorBytes,conditions:[sa,sa2,sb],savedContexts:[ca,ca2,cb]});
 return {catalog,a,a2,b,b2,b3,ca,ca2,cb,sa,sa2,sb,trust,pPublic,pPrivate,pHybrid,pEvent,descriptorBytes,engineBytes};
}
