import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width===390,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url())});
  await p.goto(base);await p.getByRole('link',{name:'Atlantic Corridor — Landscape Preview'}).click();
  await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:90000});
  assert.equal(await p.locator('#stage').getAttribute('data-view'),'aerial');
  const initial=await p.locator('#world').screenshot();await p.locator('#zoom-in').click();await p.waitForTimeout(400);assert.ok(!initial.equals(await p.locator('#world').screenshot()));
  await p.locator('#plan').click();await p.waitForTimeout(300);assert.equal(await p.locator('#stage').getAttribute('data-view'),'plan');assert.ok(await p.locator('#map').isVisible());
  if(process.env.ATLANTIC_SCREENSHOTS){await mkdir(process.env.ATLANTIC_SCREENSHOTS,{recursive:true});await p.locator('#stage').screenshot({path:process.env.ATLANTIC_SCREENSHOTS+'/plan-'+viewport.width+'.png'})}
  for(const id of ['six-tee','headland','seven-landing','eight-landing','eight-green','inlet','nine-tee']){
   await p.locator('#viewpoint').selectOption(id);await p.waitForTimeout(300);assert.equal(await p.locator('#stage').getAttribute('data-view'),'ground');assert.match(await p.locator('#position').textContent(),/m elevation/);
   if(process.env.ATLANTIC_SCREENSHOTS)await p.locator('#stage').screenshot({path:process.env.ATLANTIC_SCREENSHOTS+'/'+id+'-'+viewport.width+'.png'});
  }
  const pos=await p.locator('#position').textContent();await p.locator('[data-move="forward"]').click();await p.waitForTimeout(100);assert.notEqual(await p.locator('#position').textContent(),pos);
  await p.locator('#reset').click();await p.waitForTimeout(400);assert.equal(await p.locator('#stage').getAttribute('data-view'),'aerial');
  if(process.env.ATLANTIC_SCREENSHOTS)await p.locator('#stage').screenshot({path:process.env.ATLANTIC_SCREENSHOTS+'/aerial-'+viewport.width+'.png'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  await p.getByRole('link',{name:'Play existing TIPLinks holes (unchanged)'}).click();await p.waitForURL('**/tiplinks/');assert.ok(await p.getByRole('heading',{name:'TIPLinks',exact:true}).isVisible());
  await ctx.close();console.log('PASS Atlantic landscape '+viewport.width+'×'+viewport.height+'; aerial/zoom/topo/seven ground views/movement/isolation/existing course link');
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{const a=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...r){return t==='webgl'?null:a.call(this,t,...r)}});
 const p=await ctx.newPage();await p.goto(base+'atlantic/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:60000});
 assert.equal(await p.locator('#stage').getAttribute('data-view'),'plan');assert.match(await p.locator('#status').textContent(),/unavailable/);await ctx.close();console.log('PASS non-WebGL topographic fallback');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
