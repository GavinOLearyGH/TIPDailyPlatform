import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compileLabs} from '../construction/compiler.mjs';
import {authorBackNineBunkers} from '../tiplinks/back-nine-bunker-v10.mjs';
export async function publishBackNineBunkers(root,dist){
 const {clusterData:baseline}=await import(pathToFileURL(join(dist,'tiplinks/cluster-v37.generated.mjs')));
 const design=authorBackNineBunkers(baseline),data=await compileLabs(design.sources,{geometryFor:design.geometryFor});
 for(let i=0;i<9;i++)await writeFile(join(dist,'tiplinks/back-nine-h'+(i+10)+'-phase-c.generated.mjs'),'export const data='+JSON.stringify(Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[data[k][i]]])))+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v38.generated.mjs'),"import {clusterData as prev} from './cluster-v37.generated.mjs';\n"+Array.from({length:9},(_,i)=>"import {data as h"+i+"} from './back-nine-h"+(i+10)+"-phase-c.generated.mjs';").join('\n')+"\nconst back=["+Array.from({length:9},(_,i)=>"h"+i).join(',')+"];\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k].slice(0,9),...back.flatMap(h=>h[k])]]));\n");
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 await copy('tiplinks/back-nine-bunker-cluster-v10.mjs','tiplinks/back-nine-bunker-cluster-v10.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await mkdir(join(dist,'tiplinks-back-nine-bunkers'),{recursive:true});await mkdir(join(dist,'estate-back-nine-bunkers'),{recursive:true});
 const repl=[['cluster-v37.generated.mjs','cluster-v38.generated.mjs'],['back-nine-green-cluster-v10.mjs','back-nine-bunker-cluster-v10.mjs'],['tiplinks-back-nine-greens','tiplinks-back-nine-bunkers'],['estate-back-nine-greens','estate-back-nine-bunkers'],['Phase B','Phase C'],['Back Nine Green Complex Architecture V1.0','Back Nine Bunker Architecture V1.0'],['BACK NINE GREEN COMPLEX ARCHITECTURE V1.0','BACK NINE BUNKER ARCHITECTURE V1.0'],['Back nine · Green complex architecture','Back nine · Bunker architecture'],['Explore the individually shaped greens, recovery hollows and dune shoulders of Holes 10–18. Holes 1–9 and approved fairway architecture remain unchanged.','Explore the strategic pot bunkers, directional sand faces and integrated dune shoulders of Holes 10–18. Holes 1–9, approved fairways and green complexes remain unchanged.'],['../estate-h18/','../estate-back-nine-greens/'],['TIPLinks-Back-Nine-Green-Complex-V1.0.png','TIPLinks-Back-Nine-Bunker-Architecture-V1.0.png']];
 await copy('lab/main-tiplinks-back-nine-greens.mjs','lab/main-tiplinks-back-nine-bunkers.mjs',repl);
 await copy('tiplinks-back-nine-greens/index.html','tiplinks-back-nine-bunkers/index.html',repl);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])await copy('estate-back-nine-greens/'+f,'estate-back-nine-bunkers/'+f,repl);
 return data;
}
