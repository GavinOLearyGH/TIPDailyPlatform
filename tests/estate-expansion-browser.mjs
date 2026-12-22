import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:true});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const out=process.env.ESTATE_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
 await p.goto(base+'estate-v05/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:120000});
 assert.equal(await p.locator('#viewpoint option[value^="h"][value$="-tee"]').count(),18);assert.equal(await p.locator('#routing-study tr').count(),9);assert.match(await p.locator('#routing-summary').textContent(),/7,334/);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(out)await p.locator('#stage').screenshot({path:join(out,'estate-plan.png')});
 const dl=p.waitForEvent('download');await p.locator('#export-plan').click();const download=await dl;assert.equal(download.suggestedFilename(),'TIPLinks-Estate-Expansion-Routing-V0.5.png');if(out)await download.saveAs(join(out,download.suggestedFilename()));
 await p.locator('#aerial').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='aerial'&&document.documentElement.dataset.terrainState==='ready',{},{timeout:120000});
 if(out)await p.locator('#stage').screenshot({path:join(out,'estate-aerial.png')});
 for(const id of ['great-ridge-aerial','southern-headland-aerial','south-outlook']){await p.locator('#viewpoint').selectOption(id);if(out)await p.locator('#stage').screenshot({path:join(out,id+'.png')})}
 await p.goto(base+'tiplinks-estate-v05/');await p.waitForFunction(()=>document.documentElement.dataset.labState==='ready',{},{timeout:90000});assert.equal(await p.locator('.hole-choice').count(),9);
 for(const n of [5,6,7]){
  await p.locator('[data-slug="tiplinks-hole-'+n+'"]').click();await p.locator('#start').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
  assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'9');
  if(out)await p.locator('#stage').screenshot({path:join(out,'hole-'+n+'-tee.png')});
  await p.locator('#leave').click();await p.locator('.hole-choice').first().waitFor({state:'visible'});
 }
 assert.deepEqual(errors,[]);console.log('PASS V0.5 mobile estate plan/download, aerials, headland outlook and unchanged nine-hole play');await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
