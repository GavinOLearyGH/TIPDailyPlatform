import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compileLabs} from '../construction/compiler.mjs';
import {authorBackNineGreen} from '../tiplinks/back-nine-green-v10.mjs';
export async function publishBackNineGreen(root,dist){
 const {clusterData:baseline}=await import(pathToFileURL(join(dist,'tiplinks/cluster-v36.generated.mjs')));
 const design=authorBackNineGreen(baseline),data=await compileLabs(design.sources,{geometryFor:design.geometryFor});
 for(let i=0;i<9;i++)await writeFile(join(dist,'tiplinks/back-nine-h'+(i+10)+'-phase-b.generated.mjs'),'export const data='+JSON.stringify(Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[data[k][i]]])))+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v37.generated.mjs'),"import {clusterData as prev} from './cluster-v36.generated.mjs';\n"+Array.from({length:9},(_,i)=>"import {data as h"+i+"} from './back-nine-h"+(i+10)+"-phase-b.generated.mjs';").join('\n')+"\nconst back=["+Array.from({length:9},(_,i)=>"h"+i).join(',')+"];\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k].slice(0,9),...back.flatMap(h=>h[k])]]));\n");
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 await copy('tiplinks/back-nine-green-cluster-v10.mjs','tiplinks/back-nine-green-cluster-v10.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await mkdir(join(dist,'tiplinks-back-nine-greens'),{recursive:true});await mkdir(join(dist,'estate-back-nine-greens'),{recursive:true});
 const repl=[['cluster-v35.generated.mjs','cluster-v37.generated.mjs'],['homeward-ridge-cluster-v01.mjs','back-nine-green-cluster-v10.mjs'],['tiplinks-hole18','tiplinks-back-nine-greens'],['estate-h18','estate-back-nine-greens'],['Hole 18 V0.1 — The Homeward Ridge','Back Nine Architectural Refinement V1.0 · Phase B'],['Homeward Ridge V0.1','Back Nine Green Complex Architecture V1.0'],['HOMEWARD RIDGE V0.1','BACK NINE GREEN COMPLEX ARCHITECTURE V1.0'],['FULL ESTATE V0.1','BACK NINE GREEN COMPLEX ARCHITECTURE V1.0'],['Full Estate V0.1','Back Nine Green Complex Architecture V1.0'],['The completed eighteen','Back nine · Green complex architecture'],['The Homeward Ridge completes the original eighteen-hole routing. Explore the continuous landscape, actual playing surfaces and individual hole profiles.','Explore the individually shaped greens, recovery hollows and dune shoulders of Holes 10–18. Holes 1–9 and approved fairway architecture remain unchanged.'],['../estate-h17/','../estate-h18/'],['TIPLinks-Full-Estate-V0.1.png','TIPLinks-Back-Nine-Green-Complex-V1.0.png']];
 await copy('lab/main-tiplinks-hole18.mjs','lab/main-tiplinks-back-nine-greens.mjs',repl);
 await copy('tiplinks-hole18/index.html','tiplinks-back-nine-greens/index.html',repl);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])await copy('estate-h18/'+f,'estate-back-nine-greens/'+f,repl);
 return data;
}
