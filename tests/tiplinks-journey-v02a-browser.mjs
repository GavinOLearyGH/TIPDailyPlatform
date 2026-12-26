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
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/',day='2026-12-29';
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
    p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(day+'T12:00:00Z'));p.on('dialog',d=>d.accept());
    const hasWeather=viewport.width!==320;
    await p.route('https://raw.githubusercontent.com/**',r=>hasWeather&&r.request().url().endsWith(day+'.json')?r.fulfill({json:fixture,headers:{'access-control-allow-origin':'*'}}):r.fulfill({status:404,body:'Not found'}));
    const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.labState==='ready',{},{timeout:90000});
    const overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+viewport.width);
    const shot=async key=>{if(out)await p.screenshot({path:join(out,name+'-'+viewport.width+'-'+key+'.png')})};
    await p.goto(base+'tiplinks-estate-vegetation/');
    await p.locator('.tip-app-header__name').waitFor();assert.equal(await p.title(),'TIPLinks | The Irish Par');assert.equal(await p.locator('main #holes').count(),0);
    await p.waitForFunction(()=>!document.getElementById('weather-home-status').textContent.startsWith('Checking'));
    assert.equal(await p.locator('#weather-home-grid').isVisible(),hasWeather);
    if(hasWeather)assert.match(await p.locator('#weather-home-wind').innerText(),/WSW 17 mph/);else assert.match(await p.locator('#weather-home-status').innerText(),/locked forecast is not available/);
    assert.equal(await p.locator('.developer-links').count(),0);assert.equal(await p.getByRole('link',{name:/Explore the course/}).count(),0);assert.ok(await p.locator('.course-hero').evaluate(i=>i.complete&&i.naturalWidth>0));await overflow();await shot('home');
    const toggle=p.getByRole('button',{name:'Explore TIP products'});await toggle.press('Enter');assert.equal(await p.getByRole('navigation',{name:'TIP products'}).locator('.tip-product-nav__link:not(.tiplinks-clubhouse)').count(),9);await p.keyboard.press('Escape');assert.ok(await toggle.evaluate(el=>document.activeElement===el));
    // Exercise the original race: the radio inputs can be actionable before the
    // deferred player module populates yardages and registers change handlers.
    if(viewport.width===1440)await p.route('**/tiplinks-player/player-v02d.mjs',async r=>{
     if(r.request().frame().url().includes('/tiplinks-play/'))await new Promise(resolve=>setTimeout(resolve,1500));
     await r.continue();
    });
    await p.getByRole('link',{name:'Play TIPLinks',exact:true}).click();
    // DOMContentLoaded includes evaluation of the deferred module graph;
    // click/navigation completion alone does not guarantee that initialization.
    await p.waitForLoadState('domcontentloaded');
    assert.match(await p.title(),/TIPLinks — Play/);assert.equal(await p.locator('input[name=format]').count(),4);
    for(const [raw,nine,id] of [['1',null,'1'],['3',null,'3'],['9','front','9-front'],['9','back','9-back'],['18',null,'18']]){
     await p.locator('input[name=format][value="'+raw+'"]').check();
     if(nine)await p.locator('input[name=nine][value="'+nine+'"]').check();
     const plan=roundPlan(id,day,holes);
     assert.match(await p.locator('#format-data-'+id).innerText(),new RegExp('Par '+plan.par+' · '+plan.yards.toLocaleString('en-US')+' yd'));
     assert.equal(await p.locator('#format-continue').innerText(),plan.title);await overflow();
    }
    await p.locator('input[name=format][value="9"]').check();await p.locator('input[name=nine][value="back"]').check();await shot('format');
    if(hasWeather){
      await p.locator('#format-continue:enabled').waitFor();await p.locator('#format-continue').click();
      await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
      assert.match(p.url(),/tiplinks-round\/\?format=9-back&day=2026-12-29/);assert.match(await p.locator('#hud-hole').innerText(),/Hole 10 · Par 4/);
      assert.equal(await p.locator('#weather-mode').isVisible(),false);assert.equal(await p.locator('#setup').isVisible(),false);
      assert.match(await p.locator('#round-conditions').textContent(),/2026-12-29 · Valentia · WSW 17 mph/);
      const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('tiplinks.preview.round.v1')));assert.deepEqual(saved.weather,fixture);assert.equal(saved.format,'9-back');
      await p.locator('#leave').click();await p.locator('[data-saved-resume]').waitFor();await p.locator('[data-saved-discard]').click();
      await p.locator('[data-saved-round]').waitFor({state:'hidden'});
     }else{
      await p.getByRole('link',{name:'Practice instead'}).waitFor();assert.equal(await p.locator('#format-continue').isEnabled(),false);
      await p.goto(base+'tiplinks-round/?format=9-back&day='+day);await ready();assert.match(await p.locator('#setup-status').innerText(),/locked forecast is not available/);
      assert.equal(await p.locator('#weather-mode').isVisible(),false);assert.equal(await p.evaluate(()=>localStorage.getItem('tiplinks.preview.round.v1')),null);
     }
     // A selection spanning UTC midnight must not create a different round.
     await p.goto(base+'tiplinks-round/?format=1&day=2026-12-28');await ready();assert.match(await p.locator('#setup-status').innerText(),/course day has changed/);
     assert.equal(await p.evaluate(()=>localStorage.getItem('tiplinks.preview.round.v1')),null);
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
    assert.equal(await p.locator('.developer-links').count(),0);assert.equal(await p.locator('#technical').isVisible(),false);await p.goto(base);await p.getByRole('link',{name:'Explore TIPLinks · Partner course showcase'}).click();assert.equal(await p.locator('.scorecard tbody a').count(),18);assert.match(await p.locator('.scorecard tfoot').innerText(),/72\s+6,710/);await overflow();await shot('explore');
    await p.getByRole('link',{name:'Practice Hole 16',exact:true}).click();await ready();await p.locator('[data-slug="tiplinks-hole-16"][aria-pressed=true]').waitFor();
    await p.goto(base+'tiplinks-practice/?developer=1');await ready();assert.equal(await p.locator('#technical').getAttribute('hidden'),null);assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name+' '+viewport.width+' × '+viewport.height+' · homepage, formats, weather, actual setup and course exploration');
   }
  }finally{await browser.close()}
 }
}finally{await new Promise(r=>server.close(r))}
