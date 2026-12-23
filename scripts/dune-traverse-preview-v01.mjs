import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishDuneTraverse(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['dune-traverse-v01','dune-traverse-cluster-v01'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await writeFile(join(dist,'tiplinks/dune-traverse-h13-g1.generated.mjs'),'export const data='+JSON.stringify(data)+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v30.generated.mjs'),"import {clusterData as prev} from './cluster-v29.generated.mjs';\nimport {data as h13} from './dune-traverse-h13-g1.generated.mjs';\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h13[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole13'),{recursive:true});await mkdir(join(dist,'estate-h13'),{recursive:true});
 const repl=[['cluster-v29.generated.mjs','cluster-v30.generated.mjs'],['southern-headland-cluster-v01.mjs','dune-traverse-cluster-v01.mjs'],['tiplinks-hole12','tiplinks-hole13'],['estate-h12','estate-h13'],['Hole 12 V0.1 — The Southern Headland','Hole 13 V0.1 — The Dune Traverse'],['Hole 12 complete · End of playable review','Hole 13 complete · End of playable review']];
 await copy('lab/main-tiplinks-hole12.mjs','lab/main-tiplinks-hole13.mjs',repl);
 await copy('tiplinks-hole12/index.html','tiplinks-hole13/index.html',[...repl,['Play the opening twelve holes or choose Hole 12. Holes 10–12 have refined bunker and green complexes.','Play the opening thirteen holes or choose Hole 13 — The Dune Traverse.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h13',f),join(dist,'estate-h13',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-h12',f),join(dist,'estate-h13',f));
}
