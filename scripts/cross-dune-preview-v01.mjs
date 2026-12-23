import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishCrossDune(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['routing-v09','long-dunes-v02','cross-dune-v01','cross-dune-cluster-v01'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 for(const [i,name] of ['long-dunes-h14-g2','cross-dune-h15-g1'].entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),'export const data='+JSON.stringify(Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[data[k][i]]])))+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v32.generated.mjs'),"import {clusterData as prev} from './cluster-v31.generated.mjs';\nimport {data as h14} from './long-dunes-h14-g2.generated.mjs';\nimport {data as h15} from './cross-dune-h15-g1.generated.mjs';\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k].slice(0,13),...h14[k],...h15[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole15'),{recursive:true});await mkdir(join(dist,'estate-h15'),{recursive:true});
 const repl=[['cluster-v31.generated.mjs','cluster-v32.generated.mjs'],['long-dunes-cluster-v01.mjs','cross-dune-cluster-v01.mjs'],['tiplinks-hole14','tiplinks-hole15'],['estate-h14','estate-h15'],['Hole 14 V0.1 — The Long Dunes','Hole 15 V0.1 — The Cross-Dune'],['Hole 14 complete · End of playable review','Hole 15 complete · End of playable review']];
 await copy('lab/main-tiplinks-hole14.mjs','lab/main-tiplinks-hole15.mjs',repl);
 await copy('tiplinks-hole14/index.html','tiplinks-hole15/index.html',[...repl,['Play the opening fourteen holes or choose Hole 14 — The Long Dunes.','Play the opening fifteen holes or choose Hole 15 — The Cross-Dune.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h15',f),join(dist,'estate-h15',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-h14',f),join(dist,'estate-h15',f));
}
