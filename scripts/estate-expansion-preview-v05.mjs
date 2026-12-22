// Publish independent versioned review routes. Historical routes are intact.
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishEstateExpansion(root,dist){
 const copy=async(from,to,replacements=[],base=dist)=>{
  let content=await readFile(join(base,from),'utf8');
  for(const [a,b] of replacements)content=content.replaceAll(a,b);
  await writeFile(join(dist,to),content);
 };
 const sourceRepl=[['./headland-architecture-v01.mjs','./headland-architecture-v11.mjs'],['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']];
 for(const n of ['estate-expansion-v05','estate-expansion-world-v05','estate-expansion-cluster-v05','estate-expansion-coast-v05','routing-v05','routing-v05-study'])
  await copy('tiplinks/'+n+'.mjs','tiplinks/'+n+'.mjs',sourceRepl,root);
 const repl=[['atlantic-ridge-cluster-v10.mjs','estate-expansion-cluster-v05.mjs'],['tiplinks-ridge','tiplinks-estate-v05'],['estate-ridge','estate-v05'],['main-tiplinks-ridge.mjs','main-tiplinks-estate-v05.mjs'],['Atlantic Ridge Integration V1.0','Estate Expansion V0.5']];
 await mkdir(join(dist,'tiplinks-estate-v05'),{recursive:true});await mkdir(join(dist,'estate-v05'),{recursive:true});
 await copy('lab/main-tiplinks-ridge.mjs','lab/main-tiplinks-estate-v05.mjs',repl);
 await copy('tiplinks-ridge/index.html','tiplinks-estate-v05/index.html',repl);
 for(const p of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])await copyFile(join(root,'estate-v05',p),join(dist,'estate-v05',p));
}
