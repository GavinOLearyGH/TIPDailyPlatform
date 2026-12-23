import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishRisingDiagonal(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['rising-diagonal-v01','rising-diagonal-cluster-v01'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await writeFile(join(dist,'tiplinks/rising-diagonal-h17-g1.generated.mjs'),'export const data='+JSON.stringify(data)+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v34.generated.mjs'),"import {clusterData as prev} from './cluster-v33.generated.mjs';\nimport {data as h17} from './rising-diagonal-h17-g1.generated.mjs';\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h17[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole17'),{recursive:true});await mkdir(join(dist,'estate-h17'),{recursive:true});
 const repl=[['cluster-v33.generated.mjs','cluster-v34.generated.mjs'],['saddle-cluster-v01.mjs','rising-diagonal-cluster-v01.mjs'],['tiplinks-hole16','tiplinks-hole17'],['estate-h16','estate-h17'],['Hole 16 V0.1 — The Saddle','Hole 17 V0.1 — The Rising Diagonal'],['Hole 16 complete · End of playable review','Hole 17 complete · End of playable review']];
 await copy('lab/main-tiplinks-hole16.mjs','lab/main-tiplinks-hole17.mjs',repl);
 await copy('tiplinks-hole16/index.html','tiplinks-hole17/index.html',[...repl,['Play the opening sixteen holes or choose Hole 16 — The Saddle.','Play the opening seventeen holes or choose Hole 17 — The Rising Diagonal.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h17',f),join(dist,'estate-h17',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-h16',f),join(dist,'estate-h17',f));
}
