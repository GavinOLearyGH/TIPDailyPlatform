import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {createPreviewServer} from '../scripts/preview.mjs';
import {scenario,addDay} from '../weather/valentia.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,base=origin+'/TIPDailyPlatform/',day='2026-12-29',prior=addDay(day,-1);
const early='2026-12-30T04:59:59.000Z',late='2026-12-30T05:00:01.000Z';
const lock={...scenario('calm',day),source:'Met Éireann',lockKind:'scheduled',fetchedAt:prior+'T22:00:00.000Z',modelCreatedAt:prior+'T21:45:00.000Z',warningsFetchedAt:prior+'T21:55:00.000Z'};
const moduleSource=await readFile(new URL('../dist/lab/main-tiplinks-round-v02e.mjs',import.meta.url),'utf8');
// Test-only deterministic control: still uses a trusted browser click, the real
// admitted engine and the exact live persistence/reporting path. Never published.
const harness=`\nconst testStrike=document.createElement('button');testStrike.id='test-live-strike';testStrike.textContent='Automation strike';testStrike.style='position:fixed;top:0;left:0;z-index:99999';document.body.append(testStrike);
testStrike.addEventListener('click',e=>{const {power,angle}=window.testStroke;heading=angle??heading;shoot(power,0,e.isTrusted)});\n`;
const lab=(p,state)=>p.waitForFunction(s=>document.documentElement.dataset.labState===s,state,{timeout:120000});
const events=p=>p.evaluate(async()=>{
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('tipcore.daily-touch.v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('events',{keyPath:'eventId'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 try{return await new Promise((resolve,reject)=>{const r=db.transaction('events').objectStore('events').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{db.close()}
});
const checkCount=async(p,count)=>{for(let i=0;i<30;i++){const all=await events(p);if(all.filter(e=>e.productId==='tiplinks').length===count)return all;await p.waitForTimeout(150)}assert.equal((await events(p)).filter(e=>e.productId==='tiplinks').length,count)};
const summaryFor=p=>p.evaluate(async()=>{const c=await import('../vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs');return c.createIndexedDBStore().read()});
const strike=async(p,club,power,angle)=>{await p.locator('#club').selectOption(club);await p.evaluate(({power,angle})=>window.testStroke={power,angle},{power,angle});await p.locator('#test-live-strike').click()};
async function setup(browser){
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.route('https://raw.githubusercontent.com/**',r=>r.fulfill({status:200,json:lock,headers:{'access-control-allow-origin':'*'}}));
 await ctx.route('**/lab/main-tiplinks-round-v02e.mjs',r=>r.fulfill({contentType:'application/javascript',body:moduleSource+harness}));
 if(process.env.TIPCLUBHOUSE_ROOT)await ctx.route(origin+'/TIPClubhouse/**',async r=>{
  const path=new URL(r.request().url()).pathname.slice('/TIPClubhouse/'.length)||'index.html';
  const mime={'.mjs':'application/javascript','.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
  try{await r.fulfill({contentType:mime[extname(path)]??'application/octet-stream',body:await readFile(join(process.env.TIPCLUBHOUSE_ROOT,path))})}catch{await r.fulfill({status:404})}
 });
 const p=await ctx.newPage();p.on('dialog',d=>d.accept());await p.clock.setFixedTime(new Date(day+'T12:00:00Z'));return {ctx,p};
}
async function newPublic(p,format){await p.goto(base+'tiplinks-round/?format='+format+'&day='+day);await lab(p,'playing');assert.match(await p.evaluate(()=>JSON.parse(localStorage.getItem('tiplinks.preview.round.v1')).id),/^tl-public-/)}
try{for(const [name,driver] of [['chromium',chromium],['webkit',webkit]]){
 if(process.env.TIPLINKS_BROWSER&&process.env.TIPLINKS_BROWSER!==name)continue;
 const browser=await driver.launch({headless:true,...(name==='chromium'?{args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{...(process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})})});
 try{
  const {ctx,p}=await setup(browser),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await newPublic(p,'3');await checkCount(p,0);
  await strike(p,'6 Iron',1);await lab(p,'playing');await checkCount(p,0);
  await p.clock.setFixedTime(new Date(early));await p.locator('#face-pin').click();await strike(p,'Putter',.1125);await lab(p,'complete');
  let all=await checkCount(p,1);assert.equal(all[0].participationDate,day);assert.equal(all[0].completedAt,early);
  // Actual previous product record is accepted together with a 1.1.0 TIPLinks event.
  await p.evaluate(async(instant)=>{const c=await import('../vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs');const e=await c.createEvent({productId:'tipdots',activityType:'hole-completed',completionKey:'isolated-test-dots',completedAt:instant});await c.createIndexedDBStore().record(e)},early);
  const firstSummary=await summaryFor(p);assert.equal(firstSummary.status,'available');assert.equal(firstSummary.summary.totalParticipationDays,1);assert.equal(firstSummary.summary.currentStreak,1);
  await p.locator('#leave').click();await p.waitForURL('**/tiplinks-estate-vegetation/');
  if(process.env.TIPCLUBHOUSE_ROOT){await p.goto(origin+'/TIPClubhouse/');await p.locator('#daily-touch[data-state="available"]').waitFor({state:'attached'});if(await p.locator('#install-dismiss').isVisible())await p.locator('#install-dismiss').click();await p.locator('#daily-touch').waitFor();assert.equal(await p.locator('#daily-touch-current').textContent(),'1');assert.equal(await p.locator('#daily-touch-week .is-touched.is-today').count(),1);await p.goto(base+'tiplinks-estate-vegetation/')}
  await p.clock.setFixedTime(new Date(late));await p.locator('[data-saved-resume]').click();await lab(p,'playing');assert.match(await p.locator('#hud-hole').innerText(),/Hole 7/);await checkCount(p,1);
  for(const [club,power,angle] of [['Driver',1,0],['7 Iron',1,-0.06869438157534487],['Putter',.24,.01117687904059592]]){await strike(p,club,power,angle);await lab(p,club==='Putter'?'complete':'playing')}
  all=await checkCount(p,2);assert.deepEqual(all.filter(e=>e.productId==='tiplinks').map(e=>e.participationDate).sort(),[day,'2026-12-30']);
  const nextSummary=await summaryFor(p);assert.equal(nextSummary.status,'available');assert.equal(nextSummary.summary.totalParticipationDays,2);assert.equal(nextSummary.summary.currentStreak,2);
  await p.locator('#leave').click();await p.waitForURL('**/tiplinks-estate-vegetation/');
  if(process.env.TIPCLUBHOUSE_ROOT){await p.goto(origin+'/TIPClubhouse/');await p.locator('#daily-touch[data-state="available"]').waitFor({state:'attached'});if(await p.locator('#install-dismiss').isVisible())await p.locator('#install-dismiss').click();await p.locator('#daily-touch').waitFor();assert.equal(await p.locator('#daily-touch-current').textContent(),'2');assert.equal(await p.locator('#daily-touch-week .is-touched').count(),2)}
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name+' public hole-out, new resumed hole, UTC/ET day, real IndexedDB, legacy pilot and '+(process.env.TIPCLUBHOUSE_ROOT?'Clubhouse 0.5.2 reader':'shared reader'));
  // Exercise the four remaining public formats through the same real engine,
  // verified journal writes and shared browser store. Keep a single origin
  // history to verify four same-day completions still award one day.
  const formats=await setup(browser);
  const recipes={
   '1':[['6 Iron',1],['Putter',.1125]],
   '9-front':[['Driver',1,0],['LW',1,-0.004135768030453688],['Putter',.2,-0.004135768030580794]],
   '9-back':[['Driver',1,0],['GW',1,-0.047492571985686946],['Putter',.2,-0.047490245467805434]],
   '18':[['Driver',1,0],['LW',1,-0.004135768030453688],['Putter',.2,-0.004135768030580794]]
  };
  let count=0;
  for(const [format,recipe] of Object.entries(recipes)){
   const page=formats.p;
   await newPublic(page,format);await checkCount(page,count);
   for(const [i,[club,power,angle]] of recipe.entries()){
    if(format==='1'&&club==='Putter')await page.locator('#face-pin').click();
    await strike(page,club,power,angle);
    const last=i===recipe.length-1;await lab(page,last?'complete':'playing');
    if(!last)await checkCount(page,count);
   }
   const journal=await page.evaluate(()=>JSON.parse(localStorage.getItem('tiplinks.preview.round.v1')));
   assert.equal(journal.format,format);assert.equal(journal.records.length,1);
   assert.equal(journal.records[0].shots.at(-1).proof.complete,true);
   const earned=await checkCount(page,++count);
   assert.equal(new Set(earned.filter(e=>e.productId==='tiplinks').map(e=>e.eventId)).size,count);
   assert.ok(earned.every(e=>e.participationDate===day));
   const {status,summary}=await summaryFor(page);
   assert.equal(status,'available');assert.equal(summary.currentStreak,1);assert.equal(summary.totalParticipationDays,1);
   await page.locator('#leave').click();await page.waitForURL('**/tiplinks-estate-vegetation/');
   await page.locator('[data-saved-discard]').click();await page.locator('[data-saved-round]').waitFor({state:'hidden'});
   await checkCount(page,count);console.log('PASS '+name+' '+format+' verified first hole; same-day streak remains one');
  }
  await formats.ctx.close();
  const review=await setup(browser);await review.p.goto(base+'tiplinks-round/?format=1&review=1');await lab(review.p,'ready');await review.p.locator('#weather-mode').selectOption('calm');await review.p.locator('#start').click();await lab(review.p,'playing');
  await strike(review.p,'6 Iron',1);await lab(review.p,'playing');await review.p.locator('#face-pin').click();await strike(review.p,'Putter',.1125);await lab(review.p,'complete');await checkCount(review.p,0);await review.ctx.close();console.log('PASS '+name+' identical real hole-out in review does not qualify');
  const blocked=await setup(browser);await blocked.ctx.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw Error('blocked for isolated test')}}));
  await newPublic(blocked.p,'1');await strike(blocked.p,'6 Iron',1);await lab(blocked.p,'playing');await blocked.p.locator('#face-pin').click();await strike(blocked.p,'Putter',.1125);await lab(blocked.p,'complete');
  assert.equal(await blocked.p.evaluate(()=>JSON.parse(localStorage.getItem('tiplinks.preview.round.v1')).records[0].shots.at(-1).proof.complete),true);
  await blocked.ctx.close();console.log('PASS '+name+' rejected storage does not interrupt successful hole-out or checkpoint');
 }finally{await browser.close()}
}}finally{await new Promise(r=>server.close(r))}
