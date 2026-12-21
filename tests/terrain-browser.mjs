import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width!==1280,serviceWorkers:'block'});const p=await ctx.newPage(),errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url())});
  await p.goto(base);await p.getByRole('link',{name:'Digital Terrain Study'}).click();
  await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:60000});
  const stage=p.locator('#stage'),pixels=()=>p.locator('#world').screenshot();
  assert.match(await p.locator('.eyebrow').textContent(),/V0.2/);assert.equal(await stage.getAttribute('data-view'),'aerial');assert.equal(await p.locator('#world').isVisible(),true);
  const initial=await pixels();
  await p.locator('#zoom-in').click();await p.waitForTimeout(350);assert.ok(!initial.equals(await pixels()),'actual aerial zoom pixels');
  await p.locator('#plan').click();await p.waitForTimeout(300);assert.equal(await stage.getAttribute('data-view'),'plan');assert.ok(!initial.equals(await p.locator('#map').screenshot()),'different topographic rendering');
  await p.locator('#viewpoint').selectOption('dunes');await p.waitForTimeout(300);assert.equal(await stage.getAttribute('data-view'),'ground');
  const ground=await pixels(),position=await p.locator('#position').textContent();await p.locator('[data-move="forward"]').click();await p.waitForTimeout(300);assert.notEqual(await p.locator('#position').textContent(),position);assert.ok(!ground.equals(await pixels()),'ground camera movement');
  await p.locator('#viewpoint').selectOption('ridge');await p.waitForTimeout(300);assert.ok(!ground.equals(await pixels()),'ridge differs from dunes');
  const ridge=await pixels();await p.locator('#viewpoint').selectOption('mountain');await p.waitForTimeout(300);assert.ok(!ridge.equals(await pixels()),'mountain outlook differs from seaward ridge');
  await p.locator('#reset').click();await p.waitForTimeout(300);assert.equal(await stage.getAttribute('data-view'),'aerial');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  if(process.env.TERRAIN_SCREENSHOTS){await p.screenshot({path:'test-results/terrain-'+viewport.width+'.png',fullPage:true});await p.locator('#plan').click();await p.waitForTimeout(250);await stage.screenshot({path:'test-results/terrain-plan-'+viewport.width+'.png'});}
  await ctx.close();console.log('PASS terrain aerial, zoom, plan, viewpoints, camera movement, reset and isolation '+viewport.width+'×'+viewport.height);
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){if(type==='webgl')return null;return original.call(this,type,...rest)}});
 const p=await ctx.newPage();await p.goto(base+'terrain/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready');assert.equal(await p.locator('#stage').getAttribute('data-view'),'plan');assert.match(await p.locator('#status').textContent(),/unavailable/);await p.locator('#reset').click();assert.match(await p.locator('#status').textContent(),/unavailable/);await ctx.close();console.log('PASS non-WebGL topographic fallback');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
