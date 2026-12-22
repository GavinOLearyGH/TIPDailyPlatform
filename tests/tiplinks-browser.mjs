import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width!==1280,reducedMotion:viewport.width===390?'no-preference':'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route(url=>/\/tiplinks\/(?:data\.generated|opening|ascent|cluster|ascent-g1|cluster-v1|cluster-v1\.generated|ascent-g1\.generated|cluster-v2|cluster-v2\.generated|cluster-v3|cluster-v3\.generated|cluster-v4|cluster-v4\.generated|cluster-v5\.generated)\.mjs$/.test(url.pathname),r=>r.abort());p.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url())});
  // Include the mobile share URL that previously triggered the query/hash
  // guard and a decorated index.html URL with attempted route overrides.
  const route=viewport.width===390?'tiplinks/?utm_source=chatgpt.com#preview':viewport.width===844?'tiplinks/index.html?course=fixture-b&hole=unknown&pin=right#other':'tiplinks/';
  await p.goto(base+route);await p.waitForFunction(()=>['ready','error'].includes(document.documentElement.dataset.labState),{},{timeout:60000});
  assert.equal(await p.locator('html').getAttribute('data-lab-state'),'ready',await p.locator('#setup-status').textContent());
  assert.equal(await p.locator('.hole-choice').count(),5);assert.match(await p.locator('#setup .eyebrow').textContent(),/Hole 5.*The Long Climb.*V0.1/);
  assert.equal(await p.locator('[data-slug="tiplinks-hole-1"]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#pin').inputValue(),'centre');
  console.log('PASS TIPLinks route, inert link metadata and default selection '+route);
  const shots=[];
  for(const slug of ['tiplinks-hole-1','tiplinks-hole-2','tiplinks-hole-3','tiplinks-hole-4','tiplinks-hole-5']){
   const second=slug.endsWith('-2'),third=slug.endsWith('-3'),fourth=slug.endsWith('-4'),fifth=slug.endsWith('-5');
   await p.locator('[data-slug="'+slug+'"]').click();await p.locator('#wind-model').selectOption('fixed');await p.locator('#wind').selectOption(second||third||fourth||fifth?'calm':'wsw');await p.locator('#pin').selectOption(second||third||fourth||fifth?'centre':'rear-right');await p.locator('#start').click();
   await p.waitForFunction(()=>['playing','error'].includes(document.documentElement.dataset.labState),{},{timeout:90000});
   assert.equal(await p.locator('html').getAttribute('data-lab-state'),'playing',await p.locator('#setup-status').textContent());
   assert.match(await p.locator('#diagnostics').textContent(),fifth?/tiplinks-long-climb-g1 · 1\.0\.0 · tipdaily-engine-0\.1\.0/:fourth?/tiplinks-descent-g3 · 1\.2\.0 · tipdaily-engine-0\.1\.0/:third?/tiplinks-summit-g3 · 1\.2\.0 · tipdaily-engine-0\.1\.0/:second?/tiplinks-ascent-g4 · 1\.3\.0 · tipdaily-engine-0\.1\.0/:/tiplinks-opening-g4 · 1\.3\.0 · tipdaily-engine-0\.1\.0/);
   assert.equal(await p.locator('#hud-hole').textContent(),fifth?'Hole 5 · Par 5':fourth?'Hole 4 · Par 4':third?'Hole 3 · Par 3':second?'Hole 2 · Par 5':'Hole 1 · Par 4');
   assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'5');
   const canvas=p.locator('#course-view');const pix=await canvas.screenshot();shots.push(pix);
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-'+viewport.width+'.png'});
   await p.locator('#expand-course').click();assert.equal(await p.locator('#expand-course').getAttribute('aria-pressed'),'true');await p.locator('#expand-course').click();
   await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');assert.ok(!pix.equals(await canvas.screenshot()),'flyover/green view changes canvas');
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-green-'+viewport.width+'.png'});
   await p.locator('#shot-view').click();await p.locator('#plan-view').click();assert.equal(await p.locator('#hole-plan').isVisible(),true);
   await p.waitForFunction(()=>Number(document.querySelector('#hole-plan').dataset.planScaleX)>0);
   for(const id of ['#map','#hole-plan']){
    const canvas=p.locator(id),sx=+await canvas.getAttribute('data-plan-scale-x'),sy=+await canvas.getAttribute('data-plan-scale-y');
    assert.ok(Math.abs(sx/sy-1)<.045,'true scale '+id+' '+sx+'/'+sy);
   }
   const planRect=await p.locator('#hole-plan').boundingBox(),closeRect=await p.locator('#close-plan').boundingBox();assert.ok(planRect.y+planRect.height<=closeRect.y+1,'button must not cover map');
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-plan-'+viewport.width+'.png'});
   assert.equal(await p.locator('.tiplinks-flag-identity').isVisible(),false);
   await p.locator('#close-plan').click();
   await p.locator('#club').selectOption(third?'6 Iron':'Driver');await p.locator('#technical summary').click();await p.locator('#manual').check();await p.locator('#test-power').evaluate((input,power)=>{input.value=power;input.dispatchEvent(new Event('input',{bubbles:true}))},third?'96':'100');await p.locator('#manual-strike').click();
   if(viewport.width===390){await p.waitForFunction(()=>document.documentElement.dataset.labState==='shot'&&Number(document.querySelector('#course-view').dataset.flightTrailPoints)>2,{},{timeout:30000});console.log('PASS active ball flight trail visible');}
   await p.waitForFunction(()=>['playing','complete','error'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent!=='0',{},{timeout:60000});
   assert.ok(['playing','complete'].includes(await p.locator('html').getAttribute('data-lab-state')),await p.locator('#shot-status').textContent());
   assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
   await p.locator('#last-shot-toggle').click();assert.equal(await p.locator('#shot-summary').isVisible(),true);
   assert.match(await p.locator('#shot-total').textContent(),/yd/);
   await p.locator('#last-shot-toggle').click();
   if(second){
    // On the dogleg the normal settling logic aims at the elbow, not the hidden pin.
    await p.locator('#club').selectOption('GW');await p.locator('#test-power').evaluate(input=>{input.value='95';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});
    assert.equal(await p.locator('#lie').textContent(),'Fairway');assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
    assert.ok(!(await p.locator('#stroke-label').textContent()).includes('penalty'));console.log('PASS ascent drive and lay-up in same scene');
   }
   if(fourth){assert.equal(await p.locator('#lie').textContent(),'Fairway');await p.locator('#face-pin').click();await p.locator('#club').selectOption('8 Iron');await p.locator('#test-power').evaluate(input=>{input.value='90';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});assert.equal(await p.locator('#lie').textContent(),'Green');assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');console.log('PASS descent drive and approach on the same landscape');}
   if(fifth){
    assert.equal(await p.locator('#lie').textContent(),'Fairway');
    await p.locator('#club').selectOption('6 Iron');await p.locator('#test-power').evaluate(input=>{input.value='100';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});assert.equal(await p.locator('#lie').textContent(),'Fairway');
    await p.locator('#face-pin').click();await p.locator('#club').selectOption('5 Iron');await p.locator('#test-power').evaluate(input=>{input.value='95';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='3',{},{timeout:60000});assert.equal(await p.locator('#lie').textContent(),'Green');
    assert.ok(!(await p.locator('#stroke-label').textContent()).includes('penalty'));assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
    await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');assert.match(await p.locator('#green-read-text').textContent(),/ft.*Stimp 11/);await p.locator('#shot-view').click();
    console.log('PASS Long Climb drive, visible lay-up and third-shot green on the shared estate');
   }
   if(third){assert.equal(await p.locator('#lie').textContent(),'Green');await p.waitForFunction(()=>Number(document.querySelector('#course-view').dataset.tipFlagMarks)>0);assert.ok(await p.locator('.tiplinks-flag-identity').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)));console.log('PASS Summit green and projected TIP shield');
    await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');
    assert.match(await p.locator('#green-read-text').textContent(),/ft.*Stimp 11/);assert.ok(await p.locator('#slope-markers').isVisible());await p.locator('#shot-view').click();
    await p.locator('#face-pin').click();await p.locator('#club').selectOption('Putter');await p.locator('#test-power').evaluate(input=>{input.value='40';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>['playing','complete'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});
    assert.ok(!(await p.locator('#stroke-label').textContent()).includes('penalty'));assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');console.log('PASS Summit Green View read and putt');
   }
   await p.locator('#face-pin').click();assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-rest-'+viewport.width+'.png'});
   console.log('PASS no retained 3D trail after shot; Patchman retained');
   await p.locator('#leave').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
  }
  assert.equal(shots.length,5);assert.ok(!shots[0].equals(shots[1]),'two distinct holes');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();console.log('PASS TIPLinks hole rendering, HUD/plan/green/fullscreen/shot/Patchman/isolation '+viewport.width+'×'+viewport.height);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
