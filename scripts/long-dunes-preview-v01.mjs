import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishLongDunes(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['long-dunes-v01','long-dunes-cluster-v01'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await writeFile(join(dist,'tiplinks/long-dunes-h14-g1.generated.mjs'),'export const data='+JSON.stringify(data)+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v31.generated.mjs'),"import {clusterData as prev} from './cluster-v30.generated.mjs';\nimport {data as h14} from './long-dunes-h14-g1.generated.mjs';\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h14[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole14'),{recursive:true});await mkdir(join(dist,'estate-h14'),{recursive:true});
 const repl=[['cluster-v30.generated.mjs','cluster-v31.generated.mjs'],['dune-traverse-cluster-v01.mjs','long-dunes-cluster-v01.mjs'],['tiplinks-hole13','tiplinks-hole14'],['estate-h13','estate-h14'],['Hole 13 V0.1 — The Dune Traverse','Hole 14 V0.1 — The Long Dunes'],['Hole 13 complete · End of playable review','Hole 14 complete · End of playable review']];
 await copy('lab/main-tiplinks-hole13.mjs','lab/main-tiplinks-hole14.mjs',repl);
 await copy('tiplinks-hole13/index.html','tiplinks-hole14/index.html',[...repl,['Play the opening thirteen holes or choose Hole 13 — The Dune Traverse.','Play the opening fourteen holes or choose Hole 14 — The Long Dunes.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h14',f),join(dist,'estate-h14',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-h13',f),join(dist,'estate-h14',f));
}
