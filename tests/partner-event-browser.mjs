import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/partner-event/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))external.push(r.url())});
 await p.goto(base+'index.html?entry=qr#player');await p.locator('#enter').waitFor();assert.equal(await p.locator('#remaining').textContent(),'5');
 await p.locator('#participants').fill('120');await p.locator('#contribution').focus();assert.match(await p.locator('#proj-gross').textContent(),/2,900/);
 await p.locator('#show-qr').click();assert.ok(await p.locator('#qr-dialog').isVisible());await p.locator('#close-qr').click();
 async function open(button){
  await p.locator(button).click();
  await p.waitForFunction(()=>['playing','error'].includes(document.documentElement.dataset.labState),{},{timeout:120000});
  assert.equal(await p.locator('html').getAttribute('data-lab-state'),'playing',await p.locator('#setup-status').textContent());
  assert.equal(await p.locator('#hud-hole').textContent(),'Hole 16 · Par 3');
  assert.ok(await p.locator('#club').isVisible());assert.ok(await p.locator('#power').isVisible());assert.equal(await p.locator('#technical').isVisible(),false);
  assert.ok(Number(await p.locator('#course-view').getAttribute('data-landscape-layers'))>=18);
  assert.equal(await p.locator('#course-view').getAttribute('data-vegetation'),'phase-d');
 }
 await open('#enter');assert.match(await p.locator('#event-attempt').textContent(),/1 of 5/);
 await p.locator('#plan-view').click();assert.ok(await p.locator('#hole-plan').isVisible());await p.locator('#close-plan').click();
 await p.locator('#green-view').click();assert.ok(await p.locator('#green-readout').isVisible());await p.locator('#shot-view').click();
 await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green',{},{timeout:60000});await p.locator('#shot-view').click();
 if(process.env.TIP_EVENT_SCREENSHOT)await p.screenshot({path:process.env.TIP_EVENT_SCREENSHOT});
 const canvas=p.locator('#course-view'),ring=p.locator('#ball-ring');await ring.waitFor({state:'visible'});const b=await ring.boundingBox(),r=await canvas.boundingBox();
 const x=b.x+b.width/2,y=b.y+b.height/2,end=Math.min(r.y+r.height-5,y+108);
 assert.ok(end-y>8,'room to pull back');
 // Exercise the actual pull-back pointer path, no manual test controls.
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,end,{steps:5});await p.waitForTimeout(200);await p.mouse.up();
 await p.waitForURL(/\/partner-event\/index\.html\?v=1\.2\.1#player$/,{timeout:90000});await p.locator('#shot-result').waitFor();
 assert.equal(await p.locator('#remaining').textContent(),'4');assert.equal(await p.locator('#report-attempts').textContent(),'1');
 assert.equal(await p.locator('#participants').inputValue(),'120');
 await p.reload();assert.equal(await p.locator('#remaining').textContent(),'4');
 await open('#next');assert.match(await p.locator('#event-attempt').textContent(),/2 of 5/);
 await p.locator('#leave').click();await p.waitForURL(/\/partner-event\/index\.html\?v=1\.2\.1#player$/);
 assert.equal(await p.locator('#remaining').textContent(),'4');
 await p.locator('#finish').click();assert.ok(await p.locator('#completed').isVisible());assert.equal(await p.locator('#remaining').textContent(),'0');
 assert.equal(await p.locator('#report-attempts').textContent(),'1');
 await open('#restart');assert.match(await p.locator('#event-attempt').textContent(),/1 of 5/);
 await p.locator('#leave').click();await p.waitForURL(/\/partner-event\/index\.html\?v=1\.2\.1#player$/);assert.equal(await p.locator('#report-attempts').textContent(),'0');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS mobile actual TIPLinks HUD, green and flyover views, plan, pointer pull/release, settled result, retained ledger, cancellation, early finish, restart, QR, projection, no external requests');
 await ctx.close();
}finally{await browser?.close();server.close()}
