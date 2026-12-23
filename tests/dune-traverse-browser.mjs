import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:true});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const out=process.env.HOLE13_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
 await p.goto(base+'tiplinks-hole13/');await p.waitForFunction(()=>['ready','error'].includes(document.documentElement.dataset.labState),{},{timeout:90000});
 assert.equal(await p.locator('html').getAttribute('data-lab-state'),'ready',await p.locator('#setup-status').textContent());
 assert.equal(await p.locator('.hole-choice').count(),13);
 await p.locator('[data-slug="tiplinks-hole-13"]').click();await p.locator('#wind-model').selectOption('fixed');await p.locator('#start').click();
 await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
 assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'13');
 assert.match(await p.locator('#hud-hole').textContent(),/Hole 13 · Par 5/);
 if(out)await p.locator('#stage').screenshot({path:join(out,'h13-tee.png')});
 await p.locator('#plan-view').click();if(out)await p.locator('#stage').screenshot({path:join(out,'h13-plan.png')});await p.locator('#close-plan').click();
 await p.locator('#flyover').click();await p.waitForTimeout(1000);if(out)await p.locator('#stage').screenshot({path:join(out,'h13-flyover.png')});
 await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');if(out)await p.locator('#stage').screenshot({path:join(out,'h13-green.png')});
 await p.locator('#shot-view').click();
 assert.equal(await p.locator('#green-view').isHidden(),true); // The par-five tee uses Flyover, which ends in Green View.
 await p.locator('#technical summary').click();await p.locator('#manual').check();
 await p.locator('#club').selectOption('Driver');await p.locator('#test-power').evaluate(el=>{el.value=100;el.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
 await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='1',{},{timeout:90000});
 assert.ok(['Green','Fringe','Fairway','Rough','Sand'].includes(await p.locator('#lie').textContent()));if(out)await p.locator('#stage').screenshot({path:join(out,'h13-approach.png')});
 await p.goto(base+'estate-h13/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:120000});
 assert.match(await p.locator('#routing-summary').textContent(),/6,655.*par 72/);assert.equal((await p.locator('#routing-study tr').first().locator('td').allTextContents())[0],'14');assert.equal(await p.locator('#routing-study tr').count(),5);
 assert.equal(await p.locator('#viewpoint option[value^="h"][value$="-tee"]').count(),18);
 assert.equal(await p.locator('#map').isVisible(),true);if(out)await p.locator('#stage').screenshot({path:join(out,'estate-h13.png')});
 assert.deepEqual(errors,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log('PASS H13 mobile setup, connected tee, plan, flyover, tee shot and full estate review');
 await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
