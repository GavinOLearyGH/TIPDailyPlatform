import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://raw.githubusercontent.com/**',route=>route.fulfill({status:404,body:'Not found'}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/');
  await page.getByRole('link',{name:'Play TIPLinks · Daily Atlantic Weather'}).click();
  await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
  assert.equal(await page.locator('#holes button').count(),18);
  await page.locator('#weather-mode').selectOption('gale');
  await page.waitForFunction(()=>!document.querySelector('#start').disabled);
  assert.match(await page.locator('#weather-title').textContent(),/not real weather/);
  assert.match(await page.locator('#weather-playing').textContent(),/25 mph.*Stimp 9/);
  await page.locator('#holes button').nth(5).click();
  await page.locator('#start').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:60000});
  assert.match(await page.locator('#game-weather').textContent(),/Review scenario/);
  await page.locator('#reset').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='playing',{},{timeout:60000});
  await page.locator('#leave').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
  await page.locator('#weather-mode').selectOption('reverse');assert.match(await page.locator('#weather-playing').textContent(),/Stimp 13/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  await ctx.close();
 }
 console.log('PASS mobile and desktop Atlantic daily-weather practice');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
