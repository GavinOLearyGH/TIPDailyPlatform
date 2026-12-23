import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPreviewServer} from '../scripts/preview.mjs';
import vm from 'node:vm';
const root=fileURLToPath(new URL('../',import.meta.url)),dist=join(root,'dist');
const page=await readFile(join(root,'course-development/index.html'),'utf8');
const script=await readFile(join(root,'course-development/guide.mjs'),'utf8');
const stageIds=['foundation','vision','terrain','routing','connected','hole','fairways','greens','bunkers','vegetation','integration','verification'];
test('the developer playbook publishes one structured, stage-gated original-course standard',async()=>{
 const built=await readFile(join(dist,'course-development/index.html'),'utf8');assert.equal(built,page);
 for(const name of ['index.html','guide.css','guide.mjs'])assert.deepEqual(await readFile(join(dist,'course-development',name)),await readFile(join(root,'course-development',name)));
 const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'unique anchor IDs');
 assert.equal((page.match(/<article id="/g)??[]).length,12);
 assert.equal((page.match(/<h3>Approval gate<\/h3>/g)??[]).length,12);
 assert.equal((page.match(/<h3>TIPLinks learning<\/h3>/g)??[]).length,12);
 for(const id of stageIds){
  assert.ok(page.includes('<article id="'+id+'"'));assert.ok(page.includes('href="#'+id+'"'));assert.ok(page.includes('data-copy="prompt-'+id+'"'));assert.ok(page.includes('id="prompt-'+id+'"'));
 }
 const master=page.match(/<pre id="master-prompt"[^>]*>([\s\S]+?)<\/pre>/)[1];
 assert.ok(master.length>4500);
 for(const v of ['[COURSE NAME]','Course Data Contract','Continuous','routing','Stage-gated','gh-pages','human'])assert.ok(master.toLowerCase().includes(v.toLowerCase()),v);
 assert.match(page,/noindex, nofollow/);assert.match(page,/connect-src 'none'/);
 assert.match(await readFile(join(dist,'app/main.mjs'),'utf8'),/Open Course Development Playbook.+course-development\/index.html/);
 const manifest=JSON.parse(await readFile(join(dist,'artifact-manifest.json'),'utf8'));
 for(const f of ['index.html','guide.css','guide.mjs'])assert.ok(manifest.sha256['course-development/'+f]);
});
test('all internal assets, preview references and anchored navigation resolve',async()=>{
 const ids=new Set([...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 for(const [,attribute,url] of page.matchAll(/\b(href|src)="([^"]+)"/g)){
  if(url.startsWith('#')){assert.ok(ids.has(url.slice(1)),url);continue}
  if(url.startsWith('https://')){assert.ok(url.startsWith('https://github.com/GavinOLearyGH/TIPDailyPlatform'));assert.ok(!url.includes(' '),url);continue}
  const target=resolve(dist,'course-development',url+(url.endsWith('/')?'index.html':''));
  assert.ok(target.startsWith(dist+'/'),url);assert.ok((await stat(target)).isFile(),url);
 }
});
test('copy control copies the complete source text, not the visible scrolled excerpt; fallback selects it',async()=>{
 const content=new Map([['master-prompt','A complete prompt\nSecond line'],['prompt-terrain','Full terrain stage prompt']]);
 const buttons=[...content.keys()].map(key=>({dataset:{copy:key},disabled:true,focus(){this.focused=true},addEventListener(type,fn){this.fn=fn}}));
 const status={textContent:''},selection={removeAllRanges(){},addRange(r){this.range=r}};
 const elements=new Map([...content.entries()].map(([id,textContent])=>[id,{textContent,focus(){this.focused=true},closest(){return null}}]));
 const nav={open:true,querySelectorAll(){return []}};
 let copied,deny=false,legacy=false;
 const document={documentElement:{dataset:{}},querySelector(s){return s==='#contents'?nav:status},querySelectorAll(){return buttons},getElementById(id){return elements.get(id)},createRange(){return{selectNodeContents(pre){this.pre=pre}}},execCommand(type){assert.equal(type,'copy');return legacy}};
 const ctx=vm.createContext({document,window:{getSelection:()=>selection},matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{clipboard:{async writeText(text){if(deny)throw Error('Denied');copied=text}}},setTimeout(){return 1},clearTimeout(){}});
 // Execute the production DOM/clipboard wiring with the shared branded
 // header import removed; real browser coverage uses that header as well.
 vm.runInContext(script.replace(/^import[^\n]+\n/,'').replace(/^mountProductHeader[^\n]+\n/m,''),ctx);
 assert.equal(document.documentElement.dataset.playbookReady,'true');
 assert.ok(buttons.every(b=>!b.disabled));
 for(const b of buttons){await b.fn();assert.equal(copied,content.get(b.dataset.copy));assert.equal(status.textContent,'Prompt copied to clipboard.')}
 deny=true;await buttons[1].fn();assert.equal(selection.range.pre,elements.get('prompt-terrain'));assert.match(status.textContent,/Prompt selected/);
 legacy=true;await buttons[0].fn();assert.equal(status.textContent,'Prompt copied to clipboard.');assert.ok(buttons[0].focused);
});
test('local preview serves the guide and assets under the platform subpath',async()=>{
 const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/course-development/';
  for(const [path,mime] of [['','text/html'],['guide.css','text/css'],['guide.mjs','application/javascript']]){
   const res=await fetch(base+path);assert.equal(res.status,200);assert.ok(res.headers.get('content-type').startsWith(mime));
  }
 }finally{await new Promise(r=>server.close(r))}
});
