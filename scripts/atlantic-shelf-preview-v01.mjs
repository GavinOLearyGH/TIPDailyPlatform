import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishAtlanticShelf(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['atlantic-shelf-v01','atlantic-shelf-cluster-v01','routing-v08'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await writeFile(join(dist,'tiplinks/atlantic-shelf-hole11-g1.generated.mjs'),'export const data='+JSON.stringify(data)+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v28.generated.mjs'),"import {clusterData as prev} from './cluster-v27.generated.mjs';\nimport {data} from './atlantic-shelf-hole11-g1.generated.mjs';\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...data[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole11'),{recursive:true});await mkdir(join(dist,'estate-h11'),{recursive:true});
 const repl=[['cluster-v27.generated.mjs','cluster-v28.generated.mjs'],['return-atlantic-cluster-v01.mjs','atlantic-shelf-cluster-v01.mjs'],['tiplinks-hole10','tiplinks-hole11'],['estate-h10','estate-h11'],['Hole 10 V0.1 — The Return to the Atlantic','Hole 11 V0.1 — The Atlantic Shelf'],['Hole 10 complete · End of playable review','Hole 11 complete · End of playable review']];
 await copy('lab/main-tiplinks-hole10.mjs','lab/main-tiplinks-hole11.mjs',repl);
 await copy('tiplinks-hole10/index.html','tiplinks-hole11/index.html',[...repl,['Play the opening ten holes or choose Hole 10.','Play the opening eleven holes or choose Hole 11.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h11',f),join(dist,'estate-h11',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-v07',f),join(dist,'estate-h11',f));
}
