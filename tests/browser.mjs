import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const server=createPreviewServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]]){
  const mobile=width<=768;
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  await context.addInitScript(()=>{
   const set=Storage.prototype.setItem;
   set.call(localStorage,'legacy-preview-test-sentinel','preserve');
   window.__storageCalls=[];
   for(const name of ['setItem','removeItem','clear','getItem','key']){
    const original=Storage.prototype[name];
    Storage.prototype[name]=function(...args){window.__storageCalls.push(name);return original.apply(this,args)};
   }
  });
  const page=await context.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const ready=()=>page.waitForFunction(()=>document.documentElement.dataset.previewReady==='true');
  const heading=async name=>page.getByRole('heading',{name,exact:true}).waitFor();
  const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+width);
  const activate=async loc=>{if(mobile)await loc.tap();else {await loc.focus();await loc.press('Enter')}};
  const clickLink=async name=>activate(page.getByRole('link',{name,exact:true}));
  const clickButton=async name=>activate(page.getByRole('button',{name,exact:true}));
  await page.goto(url);await ready();await heading('Select a course');await overflow();
  assert.equal(await page.title(),'TIPDaily | The Irish Par');
  assert.equal(await page.getByRole('button',{name:'Explore TIP products'}).isVisible(),false);
  assert.equal(await page.locator('.tip-app-header__row').evaluate(el=>Math.round(el.getBoundingClientRect().height)),64);
  assert.ok(await page.getByRole('link',{name:'Open course'}).evaluate(el=>el.getBoundingClientRect().height>=48));
  await activate(page.locator('summary'));
  await page.getByText('0.3.0-8fab16d21f',{exact:true}).waitFor();
  await clickLink('Open course');await heading('Course A');await overflow();
  // Current revision is v1.1.0; its older occurrence cannot be reopened.
  assert.ok(await page.getByRole('button',{name:'Use original revision'}).isDisabled());
  await clickLink('Original v1.0.0');await page.getByRole('button',{name:'Create simulated attempt'}).waitFor();
  await clickButton('Create simulated attempt');await page.getByText('0 of 3 fixture holes recorded · revision 0',{exact:true}).waitFor();
  await clickButton('Record fixture progress');await page.getByText('1 of 3 fixture holes recorded · revision 1',{exact:true}).waitFor();
  await clickLink('Back to courses');await heading('Select a course');
  await clickLink('View validation');await heading('Course B');await overflow();
  assert.equal(await page.getByRole('button',{name:'Create simulated attempt'}).count(),0);
  assert.equal(await page.getByText('Passed',{exact:true}).count(),4);
  await clickLink('Back to courses');await heading('Select a course');
  await clickLink('Open course');await heading('Course A');
  await clickLink('Original v1.0.0');await page.getByText('1 of 3 fixture holes recorded · revision 1',{exact:true}).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.__storageCalls),[]);
  await page.goto(url+'#course/fixture-a/1.0.0');await page.reload();await ready();await heading('Course A');
  await page.getByRole('button',{name:'Create simulated attempt'}).waitFor();
  for(const path of ['#course/unknown','#course/fixture-a/9.0.0','#course/fixture-b/1.0.0','?course=unknown']){
   await page.goto(url+path);await ready();await heading('Course unavailable');await overflow();
   assert.equal(await page.getByRole('button',{name:'Create simulated attempt'}).count(),0);
  }
  assert.deepEqual(await page.evaluate(()=>window.__storageCalls),[]);
  assert.deepEqual(errors,[]);assert.ok(requests.every(r=>r.startsWith(url)),JSON.stringify(requests));
  assert.equal((await page.goto(url+'courses/unknown/')).status(),404);
  await page.getByText('No round has been created.',{exact:false}).waitFor();
  await context.close();console.log('PASS '+width+' × '+height+' — '+(mobile?'touch':'keyboard')+' responsive shell, isolation, history, direct/invalid routes');
 }
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
