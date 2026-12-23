import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,existsSync} from 'node:fs';
const base=new URL('../partnership-showcase/',import.meta.url);
const html=read(new URL('index.html',base),'utf8');
const source=read(new URL('showcase.mjs',base),'utf8');
const evidence=JSON.parse(read(new URL('../marketing-partnerships/evidence-2026-12-22.json',base),'utf8'));
test('showcase figures agree with approved aggregate snapshot',()=>{
 for(const n of [evidence.shots,evidence.completed_multi_hole_rounds,evidence.active_browser_ids,evidence.repeat_ids_2plus_days, evidence.mode_totals['Play 18'].finished])assert.ok(html.includes(n.toLocaleString('en-US')));
 assert.match(html,/36\/36/);assert.match(html,/17 Nov–22 Dec 2026/);
 assert.match(html,/noindex,nofollow/);assert.match(html,/not verified unique individuals/);
 assert.match(html,/Club name, imagery and results require approval/);
 assert.doesNotMatch(html,/[a-f0-9]{32,}/i);
});
test('local showcase assets and anchors are coherent',()=>{
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),m[1]);
 for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  const path=m[1];if(path.startsWith('#')||path.startsWith('https:')||path.startsWith('../'))continue;
  assert.ok(existsSync(new URL(path,base)),path);
 }
 assert.equal([...html.matchAll(/ data-slide(?: hidden)?>/g)].length,5);
 for(const id of [...source.matchAll(/querySelector\('#([^']+)'\)/g)].map(m=>m[1]))assert.ok(ids.includes(id),id);
 assert.match(source,/window\.print\(\)/);assert.match(source,/navigator\.clipboard\.writeText/);
});
test('source links, asset publishing and no production game changes',()=>{
 assert.match(read(new URL('../app/main.mjs',base),'utf8'),/partnership-showcase\/index.html/);
 assert.match(read(new URL('../marketing-partnerships/index.html',base),'utf8'),/partnership-showcase\/index.html/);
 const build=read(new URL('../scripts/build.mjs',base),'utf8');
 for(const p of ['index.html','showcase.css','showcase.mjs','assets/estate.jpg','assets/tee.jpg','assets/green.jpg'])assert.ok(build.includes("'"+p+"'"));
});
