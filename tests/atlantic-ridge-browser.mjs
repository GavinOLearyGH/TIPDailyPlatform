import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const out=process.env.RIDGE_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
 await p.goto(base+'tiplinks-ridge/');await p.waitForFunction(()=>document.documentElement.dataset.labState==='ready',{},{timeout:90000});
 assert.equal(await p.locator('.hole-choice').count(),9);
 for(const n of [5,6,7]){
  await p.locator('[data-slug="tiplinks-hole-'+n+'"]').click();await p.locator('#start').click();
  await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
  assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'9');
  assert.match(await p.locator('#hud-hole').textContent(),new RegExp('Hole '+n));
  if(out)await p.locator('#stage').screenshot({path:join(out,'hole-'+n+'-tee.png')});
  await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green',{},{timeout:90000});
  if(out)await p.locator('#stage').screenshot({path:join(out,'hole-'+n+'-green.png')});
  await p.locator('#leave').click();await p.locator('.hole-choice').first().waitFor({state:'visible'});
 }
 await p.goto(base+'estate-ridge/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:90000});
 assert.equal(await p.locator('#viewpoint option[value^="h"][value$="-tee"]').count(),18);
 if(out)await p.locator('#stage').screenshot({path:join(out,'estate-plan.png')});
 await p.locator('#aerial').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='aerial',{},{timeout:120000});
 if(out)await p.locator('#stage').screenshot({path:join(out,'estate-aerial.png')});
 assert.deepEqual(errors,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('PASS H5–7 tee/flyover and estate map/aerial');
 await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
