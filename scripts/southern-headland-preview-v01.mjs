import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishSouthernHeadland(root,dist,data){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 for(const n of ['return-atlantic-v02','atlantic-shelf-v02','southern-pot-carving-v01','southern-headland-v01','southern-headland-cluster-v01'])await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 // A unique generated module per new revision; no historic package is replaced.
 for(let i=0;i<3;i++)await writeFile(join(dist,'tiplinks/southern-headland-h'+(10+i)+'-g2.generated.mjs'),'export const data='+JSON.stringify(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,[v[i]]])))+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v29.generated.mjs'),"import {clusterData as prev} from './cluster-v28.generated.mjs';\n"+[10,11,12].map(n=>"import {data as h"+n+"} from './southern-headland-h"+n+"-g2.generated.mjs';").join('\n')+"\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k].slice(0,9),...h10[k],...h11[k],...h12[k]]]));\n");
 await mkdir(join(dist,'tiplinks-hole12'),{recursive:true});await mkdir(join(dist,'estate-h12'),{recursive:true});
 const repl=[['cluster-v28.generated.mjs','cluster-v29.generated.mjs'],['atlantic-shelf-cluster-v01.mjs','southern-headland-cluster-v01.mjs'],['tiplinks-hole11','tiplinks-hole12'],['estate-h11','estate-h12'],['Hole 11 V0.1 — The Atlantic Shelf','Hole 12 V0.1 — The Southern Headland'],['Hole 11 complete · End of playable review','Hole 12 complete · End of playable review']];
 await copy('lab/main-tiplinks-hole11.mjs','lab/main-tiplinks-hole12.mjs',repl);
 await copy('tiplinks-hole11/index.html','tiplinks-hole12/index.html',[...repl,['Play the opening eleven holes or choose Hole 11.','Play the opening twelve holes or choose Hole 12. Holes 10–12 have refined bunker and green complexes.']]);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs'])await copyFile(join(root,'estate-h12',f),join(dist,'estate-h12',f));
 for(const f of ['viewer.mjs','review.css'])await copyFile(join(dist,'estate-h11',f),join(dist,'estate-h12',f));
}
