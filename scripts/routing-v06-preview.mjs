import {mkdir,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishRoutingV06(root,dist){
 await mkdir(join(dist,'estate-v06'),{recursive:true});
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])
  await copyFile(join(root,'estate-v06',f),join(dist,'estate-v06',f));
 for(const f of ['routing-v06.mjs','routing-v06-study.mjs'])
  await copyFile(join(root,'tiplinks',f),join(dist,'tiplinks',f));
}
