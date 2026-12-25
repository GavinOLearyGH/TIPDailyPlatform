import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
import {JOURNAL_KEY} from '../tiplinks-player/round-journal.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/',day='2026-12-29';
const t=d=>new Date(d+'T12:00:00Z');
const lab=(p,state)=>p.waitForFunction(s=>document.documentElement.dataset.labState===s,state,{timeout:90000});
const stored=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),JOURNAL_KEY);
const waitSaved=(p,records,shots)=>p.waitForFunction(({key,records,shots})=>{const j=JSON.parse(localStorage.getItem(key));return j?.records.length===records&&j.records.at(-1)?.shots.length===shots},{key:JOURNAL_KEY,records,shots},{timeout:90000});
const overflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
async function launchRound(p,format){
 await p.goto(base+'tiplinks-round/?format='+format);await lab(p,'ready');
 await p.locator('#weather-mode').selectOption('calm');await p.locator('#start').click();await lab(p,'playing');
}
async function strike(p,club,power){
 // Original engine test striker, enabled only in isolated automation.
 await p.locator('#technical').evaluate(e=>{e.hidden=false;e.open=true});if(!await p.locator('#manual').isChecked())await p.locator('#manual').check();
 await p.locator('#club').selectOption(club);await p.locator('#test-power').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},power);
 await p.locator('#manual-strike').click();
}
async function resume(p){
 await p.locator('[data-saved-resume]').waitFor({state:'visible'});await p.locator('[data-saved-resume]').click();await lab(p,'playing');
}
try{for(const [name,driver] of [['chromium',chromium],['webkit',webkit]]){
 if(process.env.TIPLINKS_BROWSER&&process.env.TIPLINKS_BROWSER!==name)continue;
 const opts=name==='chromium'?{args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{...(process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})};
 const browser=await driver.launch({headless:true,...opts});try{
  for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
   const ctx=await browser.newContext({viewport,hasTouch:viewport.width<600,reducedMotion:'no-preference',serviceWorkers:'block'});await ctx.route('https://raw.githubusercontent.com/**',r=>r.fulfill({status:404,body:'Not found'}));
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.clock.setFixedTime(t(day));
   await launchRound(p,'3');assert.match(await p.locator('#hud-hole').innerText(),/Hole 6/);assert.equal((await stored(p)).records.length,0);
   const conditions=await p.locator('#round-conditions').textContent();
   await strike(p,'4 Hybrid','100');await waitSaved(p,1,1);const inFlight=await p.locator('html').getAttribute('data-lab-state');assert.ok(['shot','playing'].includes(inFlight));
   console.log('Verified checkpoint during '+inFlight+' on '+name+' '+viewport.width);const first=await stored(p);assert.equal(first.records[0].shots[0].proof.penalties,1);
   await p.reload();await lab(p,'ready');assert.equal(await p.locator('#start').isVisible(),false);assert.match(await p.locator('[data-saved-status]').innerText(),/Hole 6 in progress/);await resume(p);
   assert.equal(await p.locator('#strokes').textContent(),'2');assert.match(await p.locator('#stroke-label').innerText(),/1 penalty/);assert.equal(await p.locator('#last-shot-toggle').isVisible(),true);assert.equal(await p.locator('#round-conditions').textContent(),conditions);await overflow(p);
   // Go on to the hole-out and exit BEFORE choosing Next hole.
   await p.emulateMedia({reducedMotion:'reduce'});await strike(p,'6 Iron','100');await waitSaved(p,1,2);await lab(p,'playing');assert.equal(await p.locator('#lie').innerText(),'Green');
   await p.locator('#face-pin').click();await strike(p,'Putter','11.25');await waitSaved(p,1,3);await lab(p,'complete');assert.equal(await p.locator('#score-value').textContent(),'+1');
   await p.locator('#leave').click();await p.waitForURL('**/tiplinks-estate-vegetation/');assert.match(await p.locator('[data-saved-status]').innerText(),/1 of 3 complete · Hole 7/);await overflow(p);
   // Resume a prior-day round, without a day's weather available, at the original next tee.
   await p.clock.setFixedTime(t('2026-12-30'));await resume(p);
   assert.match(await p.locator('#hud-hole').textContent(),/Hole 7/);assert.equal(await p.locator('#score-value').textContent(),'+1');assert.equal(await p.locator('#strokes').textContent(),'0');assert.equal(await p.locator('#round-conditions').textContent(),conditions);
   assert.equal((await stored(p)).day,day);assert.equal((await stored(p)).records.length,1);
   // Same-origin competing tab claims the saved round; stale tab must not advance or erase.
   const other=await ctx.newPage();other.on('pageerror',e=>errors.push(e.message));other.on('dialog',d=>d.accept());await other.clock.setFixedTime(t('2026-12-30'));await other.goto(base+'tiplinks-estate-vegetation/');await resume(other);
   await lab(p,'error');assert.match(await p.locator('#round-recovery-status').innerText(),/another tab/);assert.equal(await p.locator('#round-discard').isVisible(),false);
   await p.locator('#round-abandon').click();await p.waitForURL('**/tiplinks-estate-vegetation/');assert.equal((await stored(other)).records.length,1);
   await other.locator('#round-scorecard summary').click();await other.locator('#round-discard').click();await other.waitForURL('**/tiplinks-estate-vegetation/');assert.equal(await stored(other),null);await p.waitForFunction(()=>document.querySelector('[data-saved-round]').hidden);await other.close();
   // Final hole is durable even if the results screen was not opened yet.
   await p.clock.setFixedTime(t(day));await launchRound(p,'1');await strike(p,'6 Iron','100');await waitSaved(p,1,1);await lab(p,'playing');await p.locator('#face-pin').click();await strike(p,'Putter','11.25');await waitSaved(p,1,2);await lab(p,'complete');
   await p.locator('#leave').click();await p.waitForURL('**/tiplinks-estate-vegetation/');assert.match(await p.locator('[data-saved-status]').innerText(),/Results ready/);
   await p.getByRole('link',{name:'View saved results'}).click();await lab(p,'round-complete');assert.equal(await p.locator('#completed-score').textContent(),'-1');assert.equal(await stored(p),null);await overflow(p);assert.equal(await p.getByRole('button',{name:'Explore TIP products'}).isVisible(),true);
   await p.locator('#round-play-again').click();await lab(p,'playing');assert.equal(await p.locator('#strokes').textContent(),'0');assert.equal((await stored(p)).records.length,0);
   // New-format selection cannot silently replace the existing round.
   await p.locator('#leave').click();await p.waitForURL('**/tiplinks-estate-vegetation/');await p.getByRole('link',{name:'Play TIPLinks',exact:true}).click();await p.locator('[data-saved-resume]').waitFor({state:'visible'});await p.locator('#format-continue').click();await lab(p,'ready');assert.equal(await p.locator('#start').isVisible(),false);
   await p.locator('[data-saved-discard]').click();await p.locator('#configuration').waitFor({state:'visible'});assert.equal(await stored(p),null);
   // Damage is visible, never silently discarded.
   await p.evaluate(k=>localStorage.setItem(k,'{broken'),JOURNAL_KEY);await p.goto(base+'tiplinks-estate-vegetation/');await p.locator('[data-saved-status]').waitFor({state:'visible'});assert.match(await p.locator('[data-saved-status]').innerText(),/cannot be restored/);
   assert.equal(await p.locator('[data-saved-resume]').isVisible(),false);await p.locator('[data-saved-discard]').click();assert.equal(await stored(p),null);
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name+' '+viewport.width+'×'+viewport.height+' · accepted shot, refresh, save/exit, rollover, tab conflicts, results and damaged checkpoint');
  }
  const blocked=await browser.newContext({viewport:{width:320,height:700}});await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage blocked')}}));
  await blocked.route('https://raw.githubusercontent.com/**',r=>r.fulfill({status:404,body:'Not found'}));const p=await blocked.newPage();await p.goto(base+'tiplinks-round/?format=18');await lab(p,'ready');assert.match(await p.locator('[data-saved-status]').innerText(),/storage is unavailable/i);assert.equal(await p.locator('#start').isVisible(),false);await overflow(p);await blocked.close();
  console.log('PASS '+name+' 320×700 · unavailable storage fails closed; no overflow');
 }finally{await browser.close()}
}}finally{await new Promise(r=>server.close(r))}
