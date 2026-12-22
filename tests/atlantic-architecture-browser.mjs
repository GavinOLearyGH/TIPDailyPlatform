import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url())});
 await p.goto(base+'tiplinks-atlantic-architecture/?utm_source=review');await p.waitForFunction(()=>['ready','error'].includes(document.documentElement.dataset.labState),{},{timeout:90000});assert.equal(await p.locator('html').getAttribute('data-lab-state'),'ready',await p.locator('#setup-status').textContent());assert.equal(await p.locator('.hole-choice').count(),9);
 for(const [n,club,power] of [[6,'4 Hybrid','100'],[7,'6 Iron','100'],[8,'9 Iron','90'],[9,'4 Hybrid','100']]){
  await p.locator('[data-slug="tiplinks-hole-'+n+'"]').click();await p.locator('#wind-model').selectOption('fixed');await p.locator('#wind').selectOption('calm');await p.locator('#pin').selectOption('centre');await p.locator('#start').click();
  await p.waitForFunction(()=>['playing','error'].includes(document.documentElement.dataset.labState),{},{timeout:90000});assert.equal(await p.locator('html').getAttribute('data-lab-state'),'playing');assert.match(await p.locator('#diagnostics').textContent(),new RegExp('tiplinks-atlantic-v04-'+n+'-g2'));assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'9');
  await p.locator('#plan-view').click();await p.waitForFunction(()=>Number(document.querySelector('#hole-plan').dataset.planScaleX)>0);await p.locator('#close-plan').click();await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green',{},{timeout:40000});await p.locator('#shot-view').click();
  await p.locator('#technical summary').click();await p.locator('#manual').check();
  const strike=async(c,v,count)=>{await p.locator('#club').selectOption(c);await p.locator('#test-power').evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input',{bubbles:true}))},v);await p.locator('#manual-strike').click();await p.waitForFunction(count=>['playing','complete'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent===String(count),count,{timeout:60000});assert.equal(await p.locator('#course-view').getAttribute('data-flight-trail-points'),'0')};
  if(n!==6){await strike('Driver','100',1);assert.equal(await p.locator('#lie').textContent(),'Fairway');await p.locator('#face-pin').click()}
  await strike(club,power,n===6?1:2);assert.equal(await p.locator('#lie').textContent(),'Green');assert.equal(await p.locator('#course-view').getAttribute('data-green-grid-visible'),'true');await p.locator('#last-shot-toggle').click();assert.ok(await p.locator('#shot-summary').isVisible());await p.locator('#last-shot-toggle').click();await p.locator('#leave').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
  console.log('PASS new Atlantic mobile H'+n+' tee, plan, flyover, approach and green');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
