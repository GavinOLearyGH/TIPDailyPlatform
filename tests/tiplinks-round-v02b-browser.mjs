import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
import {scenario,addDay} from '../weather/valentia.mjs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/',day='2026-12-29',prior=addDay(day,-1);
const fixture={...scenario('calm',day),source:'Met Éireann',lockKind:'scheduled',fetchedAt:prior+'T22:00:00.000Z',modelCreatedAt:prior+'T21:45:00.000Z',warningsFetchedAt:prior+'T21:55:00.000Z'};
const out=process.env.ROUND_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
try{for(const [name,driver] of [['chromium',chromium],['webkit',webkit]]){
 if(process.env.TIPLINKS_BROWSER&&process.env.TIPLINKS_BROWSER!==name)continue;
 const browser=await driver.launch({headless:true,...(name==='chromium'?{args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{...(process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})})});
 try{for(const viewport of [{width:320,height:700},{width:390,height:844},{width:1440,height:900}]){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<600,reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await p.route('https://raw.githubusercontent.com/**',r=>viewport.width===1440&&r.request().url().endsWith(day+'.json')?r.fulfill({json:fixture,headers:{'access-control-allow-origin':'*'}}):r.fulfill({status:404,body:'Not found'}));
  const lab=async state=>{await p.waitForFunction(s=>document.documentElement.dataset.labState===s||document.documentElement.dataset.labState==='error',state,{timeout:120000});assert.equal(await p.locator('html').getAttribute('data-lab-state'),state,await p.locator('#setup-status').textContent()+' / '+await p.locator('#round-recovery-status').textContent())};
  const overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
  const shot=async k=>{if(out)await p.screenshot({path:join(out,name+'-'+viewport.width+'-'+k+'.png')})};
  if(viewport.width===320){
   // All choices keep the approved totals, and missing real weather never auto-substitutes a scenario.
   await p.goto(base+'tiplinks-play/');await p.locator('input[name=format][value="9"]').check();await p.locator('input[name=nine][value="back"]').check();await p.locator('#format-status').waitFor({state:'visible'});assert.equal(await p.locator('#format-continue').isEnabled(),false);await p.goto(base+'tiplinks-round/?format=9-back&review=1');await lab('ready');
   assert.match(await p.locator('#round-preview-title').textContent(),/Back nine · Holes 10–18/);assert.equal(await p.locator('#start').isEnabled(),false);assert.match(await p.locator('#weather-title').textContent(),/No locked forecast/);
   await p.locator('#weather-mode').selectOption('calm');assert.equal(await p.locator('#start').isEnabled(),true);await overflow();await shot('setup');
   await p.goto(base+'tiplinks-round/?format=2');await lab('error');assert.equal(await p.locator('#start').isEnabled(),false);assert.match(await p.locator('#setup-status').textContent(),/valid round format/);
  }else{
   const one=viewport.width===390;
   await p.goto(base+'tiplinks-round/?format='+(one?'1':'3')+'&review=1');await lab('ready');
   assert.match(await p.locator('#round-preview-title').textContent(),one?/Play 1 · Hole 6/:/Play 3 · Holes 6–8/);
   if(one){assert.equal(await p.locator('#start').isEnabled(),false);await p.locator('#weather-mode').selectOption('calm')}
   else assert.match(await p.locator('#weather-title').textContent(),/locked forecast/);
   await p.locator('#start').click();await lab('playing');
   assert.match(await p.locator('#hud-hole').textContent(),/Hole 6 · Par 3/);assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'18');assert.match(await p.locator('#round-progress').textContent(),one?/0 of 1/:/0 of 3/);
   assert.equal(await p.locator('#reset').isVisible(),false);assert.equal(await p.locator('#technical').isVisible(),false);assert.equal(await p.getByRole('button',{name:'Explore TIP products'}).isVisible(),false);
   const conditions=await p.locator('#round-conditions').textContent();await overflow();await shot('tee');
   // Test harness exposes the original manual striker only to drive real engine
   // shots deterministically; the deployed round never exposes this control.
   await p.locator('#technical').evaluate(e=>{e.hidden=false;e.open=true});await p.locator('#manual').check();
   async function strike(club,power,count,expected){
    await p.locator('#club').selectOption(club);await p.locator('#test-power').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},power);await p.locator('#manual-strike').click();
    await p.waitForFunction(n=>['playing','complete','error'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent===String(n),count,{timeout:90000});await lab(expected);
   }
   if(one){await strike('4 Hybrid','100',2,'playing');assert.match(await p.locator('#stroke-label').textContent(),/1 penalty/)}
   await strike('6 Iron','100',one?3:1,'playing');assert.equal(await p.locator('#lie').textContent(),'Green');await p.locator('#face-pin').click();
   await strike('Putter','11.25',one?4:2,'complete');assert.equal(await p.locator('#score-value').textContent(),one?'+1':'-1');
   assert.equal(await p.locator('#round-running-score').textContent(),one?'+1':'-1');await p.locator('#round-scorecard summary').click();assert.match(await p.locator('#round-scorecard-body tr').first().innerText(),one?/6\s+3\s+195\s+4\s+\+1/:/6\s+3\s+195\s+2\s+-1/);await overflow();await shot('scorecard');
   if(one){
    assert.equal(await p.locator('#next-hole').textContent(),'View round results');await p.locator('#next-hole').click();await lab('round-complete');
    assert.equal(await p.locator('#completed-score').textContent(),'+1');assert.match(await p.locator('#completed-strokes').textContent(),/4 strokes · Par 3/);assert.match(await p.locator('#completed-penalties').textContent(),/1 penalty stroke/);assert.equal(await p.locator('#final-scorecard-body tr').count(),1);assert.equal(await p.getByRole('button',{name:'Explore TIP products'}).isVisible(),true);await overflow();await shot('results');
    await p.locator('#round-play-again').click();await lab('playing');assert.match(await p.locator('#hud-hole').textContent(),/Hole 6/);assert.equal(await p.locator('#round-running-score').textContent(),'E');assert.equal(await p.locator('#round-conditions').textContent(),conditions);assert.equal(await p.locator('#strokes').textContent(),'0');
   }else{
    assert.equal(await p.locator('#next-hole').textContent(),'Next hole · 7');await p.locator('#next-hole').click();await lab('playing');
    assert.match(await p.locator('#hud-hole').textContent(),/Hole 7/);assert.equal(await p.locator('#strokes').textContent(),'0');assert.equal(await p.locator('#score-value').textContent(),'-1');assert.equal(await p.locator('#round-conditions').textContent(),conditions);assert.equal(await p.locator('#round-progress').textContent(),'1 of 3 holes complete');await overflow();await shot('next');
   }
   if(!await p.locator('#round-scorecard').evaluate(e=>e.open))await p.locator('#round-scorecard summary').click();
   p.once('dialog',d=>d.dismiss());await p.locator('#round-discard').click();assert.equal(await p.locator('#game').isVisible(),true);
   p.once('dialog',d=>d.accept());await p.locator('#round-discard').click();await p.waitForURL('**/tiplinks-estate-vegetation/');assert.match(await p.locator('h1').innerText(),/Welcome to TIPLinks/);
  }
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name+' '+viewport.width+'×'+viewport.height+' · round setup, boundaries, scores, conditions and lifecycle');
 }}finally{await browser.close()}
}}finally{await new Promise(r=>server.close(r))}
