// Versioned entry points so clients that cached the initial headland preview
// cannot combine the new sealed H6 geometry with an old module graph.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
export async function versionHeadlandPreview(dist){
 const copy=async(from,to,replacements=[])=>{
  let content=await readFile(join(dist,from),'utf8');
  for(const [a,b] of replacements)content=content.replaceAll(a,b);
  await writeFile(join(dist,to),content);
 };
 await copy('tiplinks/headland-tee-g1.generated.mjs','tiplinks/headland-tee-g2.generated.mjs');
 await copy('tiplinks/cluster-v24.generated.mjs','tiplinks/cluster-v24-1.generated.mjs',[['headland-tee-g1.generated.mjs','headland-tee-g2.generated.mjs']]);
 await copy('tiplinks/headland-architecture-v01.mjs','tiplinks/headland-architecture-v11.mjs');
 await copy('tiplinks/headland-architecture-cluster-v01.mjs','tiplinks/headland-architecture-cluster-v11.mjs',[['headland-architecture-v01.mjs','headland-architecture-v11.mjs']]);
 const repl=[['cluster-v24.generated.mjs','cluster-v24-1.generated.mjs'],['headland-architecture-cluster-v01.mjs','headland-architecture-cluster-v11.mjs'],['tiplinks-headland','tiplinks-headland-v11'],['estate-headland','estate-headland-v11'],['Headland Refinement V1.0','Headland Refinement V1.1'],['HEADLAND REFINEMENT V1.0','HEADLAND REFINEMENT V1.1'],['Headland-Refinement-V1.0','Headland-Refinement-V1.1']];
 await mkdir(join(dist,'tiplinks-headland-v11'),{recursive:true});
 await mkdir(join(dist,'estate-headland-v11'),{recursive:true});
 await copy('lab/main-tiplinks-headland.mjs','lab/main-tiplinks-headland-v11.mjs',repl);
 await copy('tiplinks-headland/index.html','tiplinks-headland-v11/index.html',repl);
 for(const file of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs'])await copy('estate-headland/'+file,'estate-headland-v11/'+file,repl);
}
