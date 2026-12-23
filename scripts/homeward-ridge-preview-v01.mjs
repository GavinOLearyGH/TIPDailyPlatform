import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishHomewardRidge(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['homeward-ridge-v01','homeward-ridge-cluster-v01'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await writeFile(join(dist,'tiplinks/homeward-ridge-h18-g1.generated.mjs'),'export const data='+JSON.stringify(data)+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v35.generated.mjs'),"import {clusterData as prev} from './cluster-v34.generated.mjs';\nimport {data as h18} from './homeward-ridge-h18-g1.generated.mjs';\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h18[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole18'),{recursive:true});await mkdir(join(dist,'estate-h18'),{recursive:true});
 const repl=[['cluster-v34.generated.mjs','cluster-v35.generated.mjs'],['rising-diagonal-cluster-v01.mjs','homeward-ridge-cluster-v01.mjs'],['tiplinks-hole17','tiplinks-hole18'],['estate-h17','estate-h18'],['Hole 17 V0.1 — The Rising Diagonal','Hole 18 V0.1 — The Homeward Ridge'],['Hole 17 complete · End of playable review','Hole 18 complete · End of practice review']];
 await copy('lab/main-tiplinks-hole17.mjs','lab/main-tiplinks-hole18.mjs',repl);
 await copy('tiplinks-hole17/index.html','tiplinks-hole18/index.html',[...repl,['Play the opening seventeen holes or choose Hole 17 — The Rising Diagonal.','Play all eighteen holes in sequence, or choose any hole.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h18',f),join(dist,'estate-h18',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-h17',f),join(dist,'estate-h18',f));
}
