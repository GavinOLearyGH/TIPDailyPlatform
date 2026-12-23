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
 const out=process.env.HOLE18_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
 await p.goto(base+'tiplinks-hole18/');await p.waitForFunction(()=>['ready','error'].includes(document.documentElement.dataset.labState),{},{timeout:90000});
 assert.equal(await p.locator('html').getAttribute('data-lab-state'),'ready',await p.locator('#setup-status').textContent());
 assert.equal(await p.locator('.hole-choice').count(),18);
 await p.locator('[data-slug="tiplinks-hole-14"]').click();assert.match(await p.locator('#configuration').textContent(),/550 yd/);await p.locator('[data-slug="tiplinks-hole-17"]').click();await p.locator('#wind-model').selectOption('fixed');await p.locator('#start').click();
 await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
 assert.match(await p.locator('#hud-hole').textContent(),/Hole 17 · Par 4/);assert.equal(await p.locator('#next-hole').isVisible(),false);
 await p.locator('#technical summary').click();await p.locator('#manual').check();
 async function strike(club,power,count){
  await p.locator('#club').selectOption(club);await p.locator('#test-power').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},power);await p.locator('#manual-strike').click();
  await p.waitForFunction(n=>['playing','complete'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent===String(n),count,{timeout:90000});
 }
 await strike('Driver','100',1);assert.equal(await p.locator('#lie').textContent(),'Fairway');await p.locator('#face-pin').click();
 await strike('8 Iron','88',2);assert.equal(await p.locator('html').getAttribute('data-lab-state'),'complete');assert.equal(await p.locator('#next-hole').textContent(),'Next hole · 18');
 await p.locator('#next-hole').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#hud-hole').textContent.includes('Hole 18'),{},{timeout:90000});
 assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'18');
 assert.equal(await p.locator('#strokes').textContent(),'0');assert.equal(await p.locator('#result').isVisible(),false);assert.equal(await p.locator('#manual').isChecked(),false);
 if(out)await p.locator('#stage').screenshot({path:join(out,'h18-tee.png')});
 await p.locator('#plan-view').click();if(out)await p.locator('#stage').screenshot({path:join(out,'h18-plan.png')});await p.locator('#close-plan').click();
 await p.locator('#flyover').click();await p.waitForTimeout(1000);if(out)await p.locator('#stage').screenshot({path:join(out,'h18-flyover.png')});
 await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');if(out)await p.locator('#stage').screenshot({path:join(out,'h18-green.png')});
 await p.locator('#shot-view').click();
 assert.equal(await p.locator('#green-view').isHidden(),true); // The par-four tee uses Flyover, which ends in Green View.
 await p.locator('#technical summary').click();await p.locator('#manual').check();
 await p.locator('#club').selectOption('Driver');await p.locator('#test-power').evaluate(el=>{el.value=100;el.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
 await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='1',{},{timeout:90000});
 assert.equal(await p.locator('#lie').textContent(),'Fairway');if(out)await p.locator('#stage').screenshot({path:join(out,'h18-approach.png')});
 await p.locator('#face-pin').click();await strike('5 Iron','95',2);assert.equal(await p.locator('html').getAttribute('data-lab-state'),'complete');assert.equal(await p.locator('#next-hole').isVisible(),false);assert.match(await p.locator('#result-heading').textContent(),/Hole 18 complete/);
 await p.goto(base+'estate-h18/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:120000});
 assert.match(await p.locator('#routing-summary').textContent(),/6,710.*par 72/);assert.equal((await p.locator('#routing-study tr').last().locator('td').allTextContents())[0],'18');assert.equal(await p.locator('#routing-study tr').count(),18);assert.equal(await p.locator('#study-hole').inputValue(),'18');
 assert.equal(await p.locator('#viewpoint option[value^="h"][value$="-tee"]').count(),18);
 assert.equal(await p.locator('#map').isVisible(),true);if(out)await p.locator('#stage').screenshot({path:join(out,'estate-h18.png')});
 assert.deepEqual(errors,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log('PASS H18 mobile setup, connected tee, plan, flyover, tee shot and full estate review');
 await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
