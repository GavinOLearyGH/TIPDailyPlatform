import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishSaddle(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['saddle-v01','saddle-cluster-v01'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await writeFile(join(dist,'tiplinks/saddle-h16-g1.generated.mjs'),'export const data='+JSON.stringify(data)+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v33.generated.mjs'),"import {clusterData as prev} from './cluster-v32.generated.mjs';\nimport {data as h16} from './saddle-h16-g1.generated.mjs';\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h16[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole16'),{recursive:true});await mkdir(join(dist,'estate-h16'),{recursive:true});
 const repl=[['cluster-v32.generated.mjs','cluster-v33.generated.mjs'],['cross-dune-cluster-v01.mjs','saddle-cluster-v01.mjs'],['tiplinks-hole15','tiplinks-hole16'],['estate-h15','estate-h16'],['Hole 15 V0.1 — The Cross-Dune','Hole 16 V0.1 — The Saddle'],['Hole 15 complete · End of playable review','Hole 16 complete · End of playable review']];
 await copy('lab/main-tiplinks-hole15.mjs','lab/main-tiplinks-hole16.mjs',repl);
 await copy('tiplinks-hole15/index.html','tiplinks-hole16/index.html',[...repl,['Play the opening fifteen holes or choose Hole 15 — The Cross-Dune.','Play the opening sixteen holes or choose Hole 16 — The Saddle.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h16',f),join(dist,'estate-h16',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-h15',f),join(dist,'estate-h16',f));
}
