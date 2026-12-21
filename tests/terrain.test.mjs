import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {SITE,coastX,elevation,sampleHeight,tileBounds,sampleTile,viewpoints,landforms,visualMaterial} from '../terrain/model.mjs';
const tiles=tileBounds().map(b=>sampleTile(b));
const hash=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
test('one versioned metre envelope, sea datum and deterministic field',()=>{
 assert.deepEqual([SITE.width,SITE.depth,SITE.step,SITE.datum,SITE.north],[2000,1550,5,0,'-Z']);
 assert.equal(tiles.length,56);
 assert.equal(tiles.reduce((a,t)=>a+t.width*t.depth,0),3_100_000);
 for(const t of tiles){assert.equal(hash(t.heights),hash(sampleTile(t).heights));assert.ok(t.heights.every(Number.isFinite))}
 assert.throws(()=>sampleTile({x:0,z:0,width:3,depth:20}));
 for(let z=0;z<=SITE.depth;z+=5){const x=coastX(z);assert.equal(elevation(x,z),0);assert.ok(elevation(x-5,z)<0);assert.ok(elevation(x+5,z)>0)}
});
test('all neighbouring tiles share byte-exact edge vertices including clipped southern row',()=>{
 let edges=0,samples=0;
 for(const a of tiles)for(const b of tiles){
  if(a.x+a.width===b.x&&a.z===b.z){assert.equal(a.rows,b.rows);for(let j=0;j<a.rows;j++){assert.equal(a.heights[j*a.cols+a.cols-1],b.heights[j*b.cols]);samples++}edges++}
  if(a.z+a.depth===b.z&&a.x===b.x){assert.equal(a.cols,b.cols);for(let i=0;i<a.cols;i++){assert.equal(a.heights[(a.rows-1)*a.cols+i],b.heights[i]);samples++}edges++}
 }
 assert.equal(edges,97);assert.ok(samples>4500);
});
test('interpolation follows the actual study triangles at vertices and across tile borders',()=>{
 for(let z=0;z<=SITE.depth;z+=25)for(let x=0;x<=SITE.width;x+=25){assert.equal(sampleHeight(x,z),elevation(x,z))}
 const a=elevation(1000,750),b=elevation(1005,750),d=elevation(1005,755);
 assert.ok(Math.abs(sampleHeight(1004,752)-(a+(b-a)*.8+(d-b)*.4))<1e-12);
 for(let z=50;z<1500;z+=50)for(let x=250;x<2000;x+=250)assert.ok(Math.abs(sampleHeight(x-.001,z)-sampleHeight(x+.001,z))<.003);
});
test('landform scale, accessibility study (not playability certification) and visual materials',()=>{
 let min=Infinity,max=-Infinity,land=0,gentle=0,steepInland=0,steepCoast=0;
 const materials=new Set();
 for(let z=0;z<SITE.depth;z+=5)for(let x=0;x<SITE.width;x+=5){
  const h=elevation(x,z),g=Math.max(Math.abs(elevation(x+5,z)-h),Math.abs(elevation(x,z+5)-h))/5;min=Math.min(min,h);max=Math.max(max,h);materials.add(visualMaterial(x,z,h));
  if(h>0){land++;if(g<.1)gentle++;if(g>.65){if(landforms(x,z).inland>=80)steepInland++;else steepCoast++}}
 }
 assert.ok(min>=-18&&max>38&&max<50);
 assert.ok(land*25>2_300_000&&land*25<2_550_000);
 assert.ok(gentle/land>.75);
 assert.equal(steepInland,0);assert.ok(steepCoast>0,'steep reserve is intentional; not playable');
 for(const type of ['sea','sand','rock','marram','grass','ridge-grass'])assert.ok(materials.has(type),type);
 for(const p of viewpoints.filter(p=>p.mode==='ground'))assert.ok(sampleHeight(p.x,p.z)>.5,p.id);
 assert.ok(elevation(1570,265)>elevation(1430,1160));
});
test('study is an isolated static preview: no live activity, physics or contract imports',async()=>{
 const html=await readFile(new URL('../terrain/index.html',import.meta.url),'utf8');assert.match(html,/connect-src 'none'/);assert.match(html,/noindex, nofollow/);
 for(const path of ['main','model','viewer','plan']){const source=await readFile(new URL('../terrain/'+path+'.mjs',import.meta.url),'utf8');assert.doesNotMatch(source,/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|serviceWorker)\b/);assert.doesNotMatch(source,/from ['"].*(?:engine|construction|vendor|gameplay|courses)\//)}
});
