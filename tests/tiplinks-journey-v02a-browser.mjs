import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {courseDay,roundPlan} from '../tiplinks-player/round-formats.mjs';
import {holes} from '../dist/tiplinks-player/scorecard.generated.mjs';
import {scenario,addDay} from '../weather/valentia.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/',day=courseDay();
const prior=addDay(day,-1),fixture={...scenario('atlantic',day),source:'Met Éireann',lockKind:'scheduled',fetchedAt:prior+'T22:00:00.000Z',modelCreatedAt:prior+'T21:45:00.000Z',warningsFetchedAt:prior+'T21:55:00.000Z'};
const out=process.env.TIPLINKS_JOURNEY_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
try{
 for(const [name,driver] of [['chromium',chromium],['webkit',webkit]]){
  if(process.env.TIPLINKS_BROWSER&&process.env.TIPLINKS_BROWSER!==name)continue;
  const opts=name==='chromium'?{args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{...(process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})};
  const browser=await driver.launch({headless:true,...opts});
  try{
   for(const viewport of [{width:320,height:700},{width:390,height:844},{width:1440,height:900}]){
    const ctx=await browser.newContext({viewport,hasTouch:viewport.width<600,reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const hasWeather=viewport.width!==320;
    await p.route('https://raw.githubusercontent.com/**',r=>hasWeather&&r.request().url().endsWith(day+'.json')?r.fulfill({json:fixture}):r.fulfill({status:404,body:'Not found'}));
    const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.labState==='ready',{},{timeout:90000});
    const overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+viewport.width);
    const shot=async key=>{if(out)await p.screenshot({path:join(out,name+'-'+viewport.width+'-'+key+'.png')})};
    await p.goto(base+'tiplinks-estate-vegetation/');
    await p.locator('.tip-app-header__name').waitFor();assert.equal(await p.title(),'TIPLinks | The Irish Par');assert.equal(await p.locator('main #holes').count(),0);
    await p.waitForFunction(()=>!document.getElementById('weather-home-status').textContent.startsWith('Checking'));
    assert.equal(await p.locator('#weather-home-grid').isVisible(),hasWeather);
    if(hasWeather)assert.match(await p.locator('#weather-home-wind').innerText(),/WSW 17 mph/);else assert.match(await p.locator('#weather-home-status').innerText(),/No locked forecast/);
    assert.ok(await p.locator('.course-hero').evaluate(i=>i.complete&&i.naturalWidth>0));await overflow();await shot('home');
    const toggle=p.getByRole('button',{name:'Explore TIP products'});await toggle.press('Enter');assert.equal(await p.getByRole('navigation',{name:'TIP products'}).locator('.tip-product-nav__link:not(.tiplinks-clubhouse)').count(),9);await p.keyboard.press('Escape');assert.ok(await toggle.evaluate(el=>document.activeElement===el));
    await p.getByRole('link',{name:'Play TIPLinks',exact:true}).click();assert.match(await p.title(),/TIPLinks — Play/);assert.equal(await p.locator('input[name=format]').count(),4);
    for(const [raw,nine,id] of [['1',null,'1'],['3',null,'3'],['9','front','9-front'],['9','back','9-back'],['18',null,'18']]){
     await p.locator('input[name=format][value="'+raw+'"]').check();
     if(nine)await p.locator('input[name=nine][value="'+nine+'"]').check();
     const plan=roundPlan(id,day,holes);
     assert.match(await p.locator('#selected-lineup').innerText(),new RegExp('Par '+plan.par+' · '+plan.yards.toLocaleString('en-US')+' yd'));
     assert.equal(await p.locator('#format-continue').getAttribute('href'),'../tiplinks-round/?format='+id);await overflow();
    }
    await p.locator('input[name=format][value="9"]').check();await p.locator('input[name=nine][value="back"]').check();await shot('format');
    await p.getByRole('link',{name:'Review playing conditions'}).click();await ready();assert.match(await p.url(),/tiplinks-round/);
    // The original weather review is still a separate unmodified developer/practice experience.
    await p.goto(base+'tiplinks-daily-weather/?format=9-back');await ready();
    await p.locator('[data-slug="tiplinks-hole-10"][aria-pressed="true"]').waitFor({state:'attached'});assert.match(await p.locator('#round-preview-title').innerText(),/Play 9 · Back nine · Holes 10–18/);
    assert.equal(await p.locator('#round-preview-holes').isVisible(),false);assert.equal(await p.locator('#start').innerText(),'Preview opening hole');
    if(!hasWeather){assert.equal(await p.locator('#start').isEnabled(),false);await p.locator('#weather-mode').selectOption('atlantic');assert.match(await p.locator('#weather-title').innerText(),/Illustrative scenario/)}
    else{assert.match(await p.locator('#weather-title').innerText(),/locked forecast/)}
    assert.equal(await p.locator('#start').isEnabled(),true);await overflow();await shot('conditions');
    if(viewport.width===390){
     await p.locator('#start').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});assert.match(await p.locator('#hud-hole').innerText(),/Hole 10 · Par 4/);assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'18');assert.equal(await p.getByRole('button',{name:'Explore TIP products'}).isVisible(),false);await p.locator('#leave').click();await ready();
    }
    await p.getByRole('link',{name:'Custom practice conditions'}).click();await ready();assert.equal(await p.locator('#holes button').count(),18);
    await p.getByRole('link',{name:'Back nine',exact:true}).click();await ready();await p.locator('[data-slug="tiplinks-hole-10"][aria-pressed=true]').waitFor();await overflow();await shot('practice');
    if(viewport.width===1440){await p.locator('#start').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});assert.match(await p.locator('#hud-hole').innerText(),/Hole 10 · Par 4/);await p.locator('#leave').click();await ready();}
    await p.getByRole('link',{name:'‹ TIPLinks home'}).click();await p.getByRole('link',{name:/Explore the course/}).click();assert.equal(await p.locator('.scorecard tbody a').count(),18);assert.match(await p.locator('.scorecard tfoot').innerText(),/72\s+6,710/);await overflow();await shot('explore');
    await p.getByRole('link',{name:'Practice Hole 16',exact:true}).click();await ready();await p.locator('[data-slug="tiplinks-hole-16"][aria-pressed=true]').waitFor();
    assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name+' '+viewport.width+' × '+viewport.height+' · homepage, formats, weather, actual setup and course exploration');
   }
  }finally{await browser.close()}
 }
}finally{await new Promise(r=>server.close(r))}
