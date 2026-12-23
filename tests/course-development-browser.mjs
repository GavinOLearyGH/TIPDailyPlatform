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
  await page.goto(base);await page.getByRole('link',{name:'Open Course Development Playbook'}).click();
  await page.waitForFunction(()=>document.documentElement.dataset.playbookReady==='true');
  assert.equal(await page.locator('article.phase').count(),12);
  assert.equal(await page.locator('details.stage-prompt').count(),12);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(viewport.width<820){await page.locator('#contents summary').click();await page.locator('nav a[href="#greens"]').click();assert.equal(await page.locator('#contents').getAttribute('open'),null)}
  const master=await page.locator('#master-prompt').textContent();
  await page.locator('button[data-copy="master-prompt"]').first().click();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),master);
  await page.locator('#greens details summary').click();
  const prompt=await page.locator('#prompt-greens').textContent();
  await page.locator('button[data-copy="prompt-greens"]').click();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),prompt);
  assert.match(await page.locator('#copy-status').textContent(),/copied/);
  assert.deepEqual(errors,[]);
  await ctx.close();
 }
 console.log('PASS desktop/mobile developer catalog, prompts and clipboard');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
