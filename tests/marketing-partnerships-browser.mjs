import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const ctx=await browser.newContext({viewport,permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.getByRole('link',{name:'Open Marketing & Partnership Playbook'}).click();
  await page.waitForFunction(()=>document.documentElement.dataset.marketingReady==='true');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:'Charities',exact:true}).click();
  assert.match(await page.locator('#audience-title').textContent(),/Charities/);
  await page.locator('#participation').fill('75');await page.locator('#costs').fill('125');assert.equal(await page.locator('#net').textContent(),'$1,875.00');
  await page.locator('#copy-scenario').click();assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/\$1,875\.00/);
  await page.locator('#prompts details summary').first().click();const prompt=await page.locator('#prompt-0').textContent();await page.locator('button[data-copy="prompt-0"]').click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),prompt);
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS marketing mobile/desktop, audience, calculator, clipboard and prompts');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
