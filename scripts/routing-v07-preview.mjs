import {mkdir,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishRoutingV07(root,dist){
 await mkdir(join(dist,'estate-v07'),{recursive:true});
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])
  await copyFile(join(root,'estate-v07',f),join(dist,'estate-v07',f));
 for(const f of ['southern-ridge-v07.mjs','routing-v07.mjs','routing-v07-study.mjs'])
  await copyFile(join(root,'tiplinks',f),join(dist,'tiplinks',f));
}
