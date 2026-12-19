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
 browser=await chromium.launch({
  headless:true,
  ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})
 });
 const widths=[[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]];
 for(const [width,height] of widths){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
  await context.addInitScript(()=>{
    // Instrument page-scoped storage calls; preserve existing synthetic sentinel.
    const set=Storage.prototype.setItem;
    set.call(localStorage,'legacy-preview-test-sentinel','preserve');
    window.__writes=[];
    for(const name of ['setItem','removeItem','clear','getItem','key']){
      const original=Storage.prototype[name];
      Storage.prototype[name]=function(...args){window.__writes.push(name);return original.apply(this,args);};
    }
  });
  const page=await context.newPage();
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  await page.goto(url);
  await page.waitForFunction(()=>document.documentElement.dataset.previewReady==='true');
  assert.equal(await page.title(),'TIPDaily | The Irish Par');
  assert.equal(await page.getByRole('heading',{name:'Multi-course foundation'}).count(),1);
  assert.equal(await page.getByRole('button',{name:'Explore TIP products'}).isVisible(),false);
  assert.equal(await page.locator('.tip-app-header__row').evaluate(el=>Math.round(el.getBoundingClientRect().height)),64);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('summary').click();
  assert.ok(await page.getByText('0.3.0-8fab16d21f',{exact:true}).isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(await page.evaluate(()=>window.__writes),[]);
  assert.deepEqual(errors,[]);
  assert.ok(requests.every(r=>r.startsWith(url)),JSON.stringify(requests));
  await page.goto(url+'?course=unknown');
  await page.waitForFunction(()=>document.documentElement.dataset.previewReady==='true');
  assert.ok(await page.getByText('Course and activity links are not available in this foundation release.').isVisible());
  assert.deepEqual(await page.evaluate(()=>window.__writes),[]);
  assert.equal((await page.goto(url+'courses/unknown/')).status(),404);
  assert.ok(await page.getByText('No round has been created.',{exact:false}).isVisible());
  await context.close();
  console.log('PASS '+width+' × '+height+' — responsive shell, version disclosure and invalid routes');
 }
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
