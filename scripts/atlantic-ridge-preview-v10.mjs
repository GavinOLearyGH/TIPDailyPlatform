// Publish a new scenery-only route, reusing the exact V24.1 packages.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishAtlanticRidge(root,dist){
 const copy=async(from,to,replacements=[],base=dist)=>{
  let content=await readFile(join(base,from),'utf8');
  for(const [a,b] of replacements)content=content.replaceAll(a,b);
  await writeFile(join(dist,to),content);
 };
 const src=[['./headland-architecture-v01.mjs','./headland-architecture-v11.mjs'],['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']];
 for(const n of ['atlantic-ridge-terrain-v10','atlantic-ridge-world-v10','atlantic-ridge-cluster-v10'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',src,root);
 const repl=[
  ['headland-architecture-cluster-v11.mjs','atlantic-ridge-cluster-v10.mjs'],
  ['headland-terrain-v01.mjs','atlantic-ridge-terrain-v10.mjs'],
  ['tiplinks-headland-v11','tiplinks-ridge'],
  ['estate-headland-v11','estate-ridge'],
  ['main-tiplinks-headland-v11.mjs','main-tiplinks-ridge.mjs'],
  ['Summit & Headland Refinement V1.1','Atlantic Ridge Integration V1.0'],
  ['SUMMIT & HEADLAND REFINEMENT V1.1','ATLANTIC RIDGE INTEGRATION V1.0'],
  ['TIPLinks-Summit-Headland-Refinement-V1.1.png','TIPLinks-Atlantic-Ridge-Integration-V1.0.png']
 ];
 await mkdir(join(dist,'tiplinks-ridge'),{recursive:true});
 await mkdir(join(dist,'estate-ridge'),{recursive:true});
 await copy('lab/main-tiplinks-headland-v11.mjs','lab/main-tiplinks-ridge.mjs',repl);
 await copy('tiplinks-headland-v11/index.html','tiplinks-ridge/index.html',repl);
 for(const file of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs'])await copy('estate-headland-v11/'+file,'estate-ridge/'+file,repl);
}
