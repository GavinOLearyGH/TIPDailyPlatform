import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]]){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<=768,hasTouch:width<=768,reducedMotion:'reduce',serviceWorkers:'block'});
 await context.addInitScript(()=>{window.storageCalls=[];for(const name of ['getItem','setItem','removeItem','clear','key']){const old=Storage.prototype[name];Storage.prototype[name]=function(...args){window.storageCalls.push(name);return old.apply(this,args)}}});
 const page=await context.newPage(),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.goto(url+'lab/index.html');await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
 const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+width);
 await overflow();assert.equal(await page.locator('.tip-app-header__row').evaluate(x=>Math.round(x.getBoundingClientRect().height)),64);
 for(const [slug,club,power] of [['elevation-lab','7 Iron','98'],['progression-lab','Driver','98']]){
 await page.locator('[data-slug="'+slug+'"]').click();await page.locator('#start').click();
 await page.waitForFunction(()=>['playing','error'].includes(document.documentElement.dataset.labState));
 assert.equal(await page.locator('html').getAttribute('data-lab-state'),'playing',await page.locator('#setup-status').textContent());
 await overflow();
 const pixels=await page.locator('#course-view').evaluate(canvas=>{document.querySelector('#face-pin').click();const gl=canvas.getContext('webgl'),p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);const colors=new Set();for(let i=0;i<p.length;i+=64)colors.add(p[i]+','+p[i+1]+','+p[i+2]);return {colors:colors.size,error:gl.getError(),width:canvas.width,height:canvas.height}});
 assert.ok(pixels.colors>12&&pixels.error===0&&pixels.width>100&&pixels.height>100,JSON.stringify(pixels));
 await page.locator('#club').selectOption(club);await page.locator('#technical summary').click();await page.locator('#manual').check();
 await page.locator('#power').evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}))},power);await page.locator('#face-pin').click();await page.locator('#strike').click();
 await page.waitForFunction(()=>['playing','complete','error'].includes(document.documentElement.dataset.labState));
 assert.notEqual(await page.locator('html').getAttribute('data-lab-state'),'error',await page.locator('#shot-status').textContent());assert.equal(await page.locator('#strokes').textContent(),'1');
 if(await page.locator('#again').isVisible()){await page.locator('#again').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='playing');assert.equal(await page.locator('#strokes').textContent(),'0')}
 await page.locator('#plan-view').click();assert.ok(await page.locator('#hole-plan').isVisible());await page.locator('#shot-view').click();await page.locator('#leave').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready')
 }
 assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>window.storageCalls),[]);assert.ok(requests.every(x=>x.startsWith(url)),JSON.stringify(requests));await context.close();console.log('PASS '+width+' × '+height+' — both course packages, WebGL, real strokes, reset, plan, isolation');
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
