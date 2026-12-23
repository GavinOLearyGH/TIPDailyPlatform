import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compileLabs} from '../construction/compiler.mjs';
import {authorBackNine} from '../tiplinks/back-nine-fairway-v10.mjs';
export async function publishBackNineFairway(root,dist){
 const {clusterData:baseline}=await import(pathToFileURL(join(dist,'tiplinks/cluster-v35.generated.mjs')));
 const design=authorBackNine(baseline),data=await compileLabs(design.sources,{geometryFor:design.geometryFor});
 for(let i=0;i<9;i++)await writeFile(join(dist,'tiplinks/back-nine-h'+(i+10)+'-phase-a.generated.mjs'),'export const data='+JSON.stringify(Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[data[k][i]]])))+';\n');
 await writeFile(join(dist,'tiplinks/cluster-v36.generated.mjs'),"import {clusterData as prev} from './cluster-v35.generated.mjs';\n"+Array.from({length:9},(_,i)=>"import {data as h"+i+"} from './back-nine-h"+(i+10)+"-phase-a.generated.mjs';").join('\n')+"\nconst back=["+Array.from({length:9},(_,i)=>"h"+i).join(',')+"];\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k].slice(0,9),...back.flatMap(h=>h[k])]]));\n");
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 await copy('tiplinks/back-nine-fairway-cluster-v10.mjs','tiplinks/back-nine-fairway-cluster-v10.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await mkdir(join(dist,'tiplinks-back-nine'),{recursive:true});await mkdir(join(dist,'estate-back-nine'),{recursive:true});
 const repl=[['cluster-v35.generated.mjs','cluster-v36.generated.mjs'],['homeward-ridge-cluster-v01.mjs','back-nine-fairway-cluster-v10.mjs'],['tiplinks-hole18','tiplinks-back-nine'],['estate-h18','estate-back-nine'],['Hole 18 V0.1 — The Homeward Ridge','Back Nine Architectural Refinement V1.0 · Phase A'],['Homeward Ridge V0.1','Back Nine Fairway Architecture V1.0'],['HOMEWARD RIDGE V0.1','BACK NINE FAIRWAY ARCHITECTURE V1.0'],['FULL ESTATE V0.1','BACK NINE FAIRWAY ARCHITECTURE V1.0'],['Full Estate V0.1','Back Nine Fairway Architecture V1.0'],['The completed eighteen','Back nine · Fairway architecture'],['The Homeward Ridge completes the original eighteen-hole routing. Explore the continuous landscape, actual playing surfaces and individual hole profiles.','Explore the reshaped fairway margins and dune landforms of Holes 10–18 on the continuous estate. Holes 1–9 retain their approved architecture.'],['../estate-h17/','../estate-h18/'],['TIPLinks-Full-Estate-V0.1.png','TIPLinks-Back-Nine-Fairway-V1.0.png']];
 await copy('lab/main-tiplinks-hole18.mjs','lab/main-tiplinks-back-nine.mjs',repl);
 await copy('tiplinks-hole18/index.html','tiplinks-back-nine/index.html',repl);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])await copy('estate-h18/'+f,'estate-back-nine/'+f,repl);
 return data;
}
