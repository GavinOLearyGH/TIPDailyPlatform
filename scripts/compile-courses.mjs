import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {compileLabs} from '../construction/compiler.mjs';
import {parseContractJSON} from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const root=new URL('../',import.meta.url),dir=new URL('generated-courses/',root);
const labs=await compileLabs(parseContractJSON(await readFile(new URL('construction/holes.json',root),'utf8')));
await mkdir(dir,{recursive:true});
for(const p of labs.packages){const m=p.manifest;await writeFile(new URL(m.slug+'-'+m.packageVersion+'.json',dir),JSON.stringify(p,null,2)+'\n')}
for(const [sha,bytes] of labs.artifacts)await writeFile(new URL(sha+'.json',dir),bytes);
await writeFile(new URL('admitted.json',dir),JSON.stringify(labs.admitted,null,2)+'\n');
console.log('Generated '+labs.packages.length+' immutable package revisions and '+labs.artifacts.length+' original geometry artifacts.');
