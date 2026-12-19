import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=new URL('../engine/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('releases/0.1.0/manifest.json',base)));
const permitted=new Set(['testing/render-probe.html','testing/render-probe.mjs',...Object.keys(manifest.files).map(x=>'releases/0.1.0/'+x)]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.slice(1);
 if(req.method!=='GET'||!permitted.has(path)){res.writeHead(404);res.end();return}
 try{res.writeHead(200,{'Content-Type':path.endsWith('.html')?'text/html':'application/javascript','Cache-Control':'no-store'});res.end(await readFile(new URL(path,base)))}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
  const page=await browser.newPage({viewport});const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(url+'testing/render-probe.html');
  await page.waitForFunction(()=>document.documentElement.dataset.engineRendered);
  const result=await page.locator('#result').textContent();
  assert.equal(await page.locator('html').getAttribute('data-engine-rendered'),'true',result);
  const {a,b}=JSON.parse(result);assert.ok(a.colors>12&&b.colors>12);assert.equal(a.width,viewport.width);assert.equal(b.width,viewport.width);
  assert.deepEqual(errors,[]);assert.ok(requests.every(u=>u.startsWith(url)));
  console.log('PASS engine WebGL '+viewport.width+' × '+viewport.height+' — two neutral surface probes, independent color, projection and pixels');
  await page.close();
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
