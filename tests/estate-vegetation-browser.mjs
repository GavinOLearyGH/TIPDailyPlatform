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
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const out=process.env.ESTATE_VEGETATION_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
 for(const n of [1,3,6,8,12,13,16,18]){
  await p.goto(base+'tiplinks-estate-vegetation/');await p.waitForFunction(()=>document.documentElement.dataset.labState==='ready',{},{timeout:90000});
  assert.equal(await p.locator('.hole-choice').count(),18);await p.locator('[data-slug="tiplinks-hole-'+n+'"]').click();await p.locator('#wind-model').selectOption('fixed');await p.locator('#start').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
  assert.match(await p.locator('#hud-hole').textContent(),new RegExp('Hole '+n+' · Par'));assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'18');
  assert.equal(await p.locator('#course-view').getAttribute('data-vegetation'),'phase-d');
  assert.ok(Number(await p.locator('#course-view').getAttribute('data-marram'))+Number(await p.locator('#course-view').getAttribute('data-fescue'))>90);
  if(out)await p.locator('#stage').screenshot({path:join(out,'h'+n+'-tee.png')});
  await p.locator('#plan-view').click();if(out)await p.locator('#stage').screenshot({path:join(out,'h'+n+'-plan.png')});await p.locator('#close-plan').click();
  if(n!==16&&n!==12){await p.locator('#flyover').click();await p.waitForTimeout(8500);if(out)await p.locator('#stage').screenshot({path:join(out,'h'+n+'-flyover.png')});}
  if(n===12||n===16){await p.locator('#green-view').click();await p.waitForTimeout(4500);if(out)await p.locator('#stage').screenshot({path:join(out,'h'+n+'-green.png')});}
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('#leave').click();
 }
 await p.goto(base+'estate-vegetation/');await p.waitForFunction(()=>document.documentElement.dataset.terrainState==='ready',{},{timeout:120000});
 assert.match(await p.locator('#routing-summary').textContent(),/6,710.*par 72/);assert.equal(await p.locator('#routing-study tr').count(),18);assert.ok(await p.locator('#map').isVisible());
 if(out)await p.locator('#stage').screenshot({path:join(out,'estate.png')});
 assert.deepEqual(errors,[]);await ctx.close();console.log('PASS Phase D mobile connected views and full estate');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
