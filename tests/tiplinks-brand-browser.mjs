import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {menuModel} from '../vendor/tipcore-0.4.0/registry/registry.mjs';
import {registryForHost} from '../vendor/tipcore-0.4.0/registry/preview-routing.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const registry=JSON.parse(await readFile(new URL('../vendor/tipcore-0.4.0/registry/products.json',import.meta.url),'utf8'));
const model=menuModel(registryForHost(registry,'gavinolearygh.github.io'),'tiplinks','test'),expected=model.groups.flatMap(g=>g.products);
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
const out=process.env.TIPLINKS_BRAND_SCREENSHOTS;if(out)await mkdir(out,{recursive:true});
const selected=process.env.TIPLINKS_BROWSER??'both';
const scenarios=[{width:320,height:700},{width:375,height:812},{width:390,height:844},{width:1440,height:900}];
try{
 for(const [name,driver] of [['chromium',chromium],['webkit',webkit]]){
  if(selected!=='both'&&selected!==name)continue;
  const opts=name==='chromium'?{args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{...(process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})};
  const browser=await driver.launch({headless:true,...opts});
  try{
   for(const viewport of scenarios){
    const ctx=await browser.newContext({viewport,hasTouch:viewport.width<600,reducedMotion:'reduce',serviceWorkers:'block'});
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.route('https://raw.githubusercontent.com/**',r=>r.fulfill({status:404,body:'Not found'}));
    const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.labState==='ready',{},{timeout:90000});
    const overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+viewport.width);
    await p.goto(base+'tiplinks-estate-vegetation/');await ready();
    assert.equal(await p.title(),'TIPLinks | The Irish Par');assert.equal(await p.locator('#holes button').count(),18);
    assert.match(await p.locator('#setup').innerText(),/18 holes · Par 72 · 6,710 yards/);
    assert.equal(await p.locator('.tip-app-header__name').innerText(),'TIPLinks');
    assert.equal(Math.round(await p.locator('.tip-app-header__row').evaluate(el=>el.getBoundingClientRect().height)),64);
    await overflow();
    if(out)await p.screenshot({path:join(out,name+'-'+viewport.width+'-home.png')});
    const toggle=p.getByRole('button',{name:'Explore TIP products'}),nav=p.getByRole('navigation',{name:'TIP products'});
    await toggle.focus();await toggle.press('Enter');assert.equal(await toggle.getAttribute('aria-expanded'),'true');await nav.waitFor();
    assert.deepEqual(await nav.locator('h3').allTextContents(),model.groups.map(g=>g.name+' · '+g.promise));
    const items=nav.locator('.tip-product-nav__link:not(.tiplinks-clubhouse)');
    assert.equal(await items.count(),9);
    for(let i=0;i<9;i++){assert.ok((await items.nth(i).innerText()).includes(expected[i].name));assert.equal(await items.nth(i).getAttribute('href'),expected[i].href)}
    assert.equal(await nav.getByRole('link',{name:'Return to TIPClubhouse'}).getAttribute('href'),'https://gavinolearygh.github.io/TIPClubhouse/');
    assert.equal(await nav.locator('[aria-current=page]').count(),1);
    assert.equal(await nav.getByRole('link',{name:/TIPDaily Springhaven/}).getAttribute('href'),'https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/');
    await overflow();if(out)await p.screenshot({path:join(out,name+'-'+viewport.width+'-menu.png')});
    await nav.getByRole('link',{name:'Return to TIPClubhouse'}).focus();await p.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.ok(await toggle.evaluate(el=>document.activeElement===el));
    await toggle.click();await nav.getByRole('button',{name:'Close product navigation'}).click();assert.ok(await toggle.evaluate(el=>document.activeElement===el));
    // Both primary player routes, same local header and nine-product switcher.
    await p.getByRole('link',{name:'Play with daily Atlantic weather'}).click();await ready();
    assert.equal(await p.locator('#holes button').count(),18);assert.equal(await p.locator('.tip-app-header__name').innerText(),'TIPLinks');
    await p.locator('#weather-mode').selectOption('gale');assert.match(await p.locator('#weather-playing').innerText(),/25 mph.*Stimp 9/);
    await overflow();
    // On representative touch and desktop layouts, launch the genuine course.
    if(viewport.width===390||viewport.width===1440){
     await p.locator('[data-slug="tiplinks-hole-6"]').click();await p.locator('#start').click();
     await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:90000});
     assert.match(await p.locator('#hud-hole').innerText(),/Hole 6 · Par 3/);
     assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'18');
     assert.match(await p.locator('#game-weather').innerText(),/Review scenario/);
     assert.equal(await toggle.isVisible(),false);assert.equal(await p.locator('.tip-app-header__identity').getAttribute('aria-disabled'),'true');
     const guarded=await p.locator('.tip-app-header__identity').evaluate(el=>!el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
     assert.equal(guarded,true);assert.ok(p.url().endsWith('/tiplinks-daily-weather/'));
     assert.equal(await p.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))),true);
     await overflow();if(out)await p.screenshot({path:join(out,name+'-'+viewport.width+'-game.png')});
     await p.locator('#leave').click();await ready();assert.equal(await toggle.isVisible(),true);
     assert.ok(await p.locator('#setup h1').evaluate(el=>document.activeElement===el));
     assert.equal(await p.evaluate(()=>window.dispatchEvent(new Event('beforeunload',{cancelable:true}))),true);
    }
    await p.getByRole('link',{name:'Custom practice conditions'}).click();await ready();assert.equal(await p.title(),'TIPLinks | The Irish Par');
    assert.equal(await p.locator('#holes button').count(),18);assert.deepEqual(errors,[]);
    await ctx.close();console.log('PASS '+name+' '+viewport.width+' × '+viewport.height+' · identity, four pillars, routes, focus, player setup'+([390,1440].includes(viewport.width)?', real game and active guard':''));
   }
  }finally{await browser.close()}
 }
}finally{await new Promise(r=>server.close(r))}
