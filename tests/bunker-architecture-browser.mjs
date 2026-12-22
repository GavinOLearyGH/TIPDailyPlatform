import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'});
 const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))external.push(r.url())});
 await p.goto(base+'tiplinks-bunkers/');
 await p.waitForFunction(()=>['ready','error'].includes(document.documentElement.dataset.labState),{},{timeout:90000});
 assert.equal(await p.locator('html').getAttribute('data-lab-state'),'ready',await p.locator('#setup-status').textContent());
 assert.equal(await p.locator('.hole-choice').count(),9);
 await p.locator('[data-slug="tiplinks-hole-6"]').click();await p.locator('#wind-model').selectOption('fixed');await p.locator('#start').click();
 await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
 assert.equal(await p.locator('#next-hole').isVisible(),false);
 await p.locator('#technical summary').click();await p.locator('#manual').check();
 async function strike(club,power,count){
  await p.locator('#club').selectOption(club);await p.locator('#test-power').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},power);await p.locator('#manual-strike').click();
  await p.waitForFunction(n=>['playing','complete'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent===String(n),count,{timeout:60000});
 }
 await strike('4 Hybrid','100',1);assert.equal(await p.locator('#lie').textContent(),'Green');await p.locator('#face-pin').click();
 await strike('Putter','31.05',2);assert.equal(await p.locator('html').getAttribute('data-lab-state'),'complete');assert.equal(await p.locator('#next-hole').textContent(),'Next hole · 7');
 await p.locator('#next-hole').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#hud-hole').textContent.includes('Hole 7'),{},{timeout:90000});
 assert.equal(await p.locator('#strokes').textContent(),'0');assert.equal(await p.locator('#result').isVisible(),false);assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'9');assert.equal(await p.locator('#manual').isChecked(),false);
 console.log('PASS actual H6 hole-out to clean H7 session');
 await p.goto(base+'estate-bunkers/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:90000});
 assert.equal(await p.locator('#map').isVisible(),true);assert.equal(await p.locator('#viewpoint option[value^="h"][value$="-tee"]').count(),18);assert.equal(await p.locator('#viewpoint option[value^="h"][value$="-green"]').count(),18);
 const downloadPromise=p.waitForEvent('download');await p.locator('#export-plan').click();const download=await downloadPromise;assert.equal(download.suggestedFilename(),'TIPLinks-Bunker-Architecture-V1.0.png');assert.equal(await download.failure(),null);
 await p.locator('#aerial').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='aerial',{},{timeout:120000});assert.equal(await p.locator('#routing-overlay').isVisible(),true);
 await p.locator('#show-routes').uncheck();await p.locator('#routing-overlay').waitFor({state:'hidden'});
 await p.locator('#viewpoint').selectOption('h18-tee');await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='ground',{},{timeout:90000});assert.match(await p.locator('#scene-label').textContent(),/18 · Proposed tee/);
 await p.locator('#viewpoint').selectOption('h6-green');await p.waitForFunction(()=>document.querySelector('#scene-label').textContent.includes('6 · Built green'));
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('PASS all estate view types, proposed and built viewpoints, export');
 await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r))}
