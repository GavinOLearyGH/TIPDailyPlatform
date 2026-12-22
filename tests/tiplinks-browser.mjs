import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width!==1280,reducedMotion:viewport.width===390?'no-preference':'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route(url=>/\/tiplinks\/(?:data\.generated|opening|ascent|cluster|ascent-g1|cluster-v1|cluster-v1\.generated|ascent-g1\.generated|cluster-v2|cluster-v2\.generated|cluster-v3|cluster-v3\.generated|cluster-v4|cluster-v4\.generated|cluster-v5\.generated)\.mjs$/.test(url.pathname),r=>r.abort());p.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url())});
  // Include the mobile share URL that previously triggered the query/hash
  // guard and a decorated index.html URL with attempted route overrides.
  const route=viewport.width===390?'tiplinks/?utm_source=chatgpt.com#preview':viewport.width===844?'tiplinks/index.html?course=fixture-b&hole=unknown&pin=right#other':'tiplinks/';
  await p.goto(base+route);await p.waitForFunction(()=>['ready','error'].includes(document.documentElement.dataset.labState),{},{timeout:60000});
  assert.equal(await p.locator('html').getAttribute('data-lab-state'),'ready',await p.locator('#setup-status').textContent());
  assert.equal(await p.locator('.hole-choice').count(),9);assert.match(await p.locator('#setup .eyebrow').textContent(),/Coastal Corridor.*Reconstruction V0.1/);
  assert.equal(await p.locator('[data-slug="tiplinks-hole-1"]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#pin').inputValue(),'centre');
  console.log('PASS TIPLinks route, inert link metadata and default selection '+route);
  const shots=[];
  for(const slug of ['tiplinks-hole-1','tiplinks-hole-2','tiplinks-hole-3','tiplinks-hole-4','tiplinks-hole-5','tiplinks-hole-6','tiplinks-hole-7','tiplinks-hole-8','tiplinks-hole-9']){
   const second=slug.endsWith('-2'),third=slug.endsWith('-3'),fourth=slug.endsWith('-4'),fifth=slug.endsWith('-5'),sixth=slug.endsWith('-6'),newHole=/[789]$/.test(slug),n=Number(slug.at(-1));
   await p.locator('[data-slug="'+slug+'"]').click();await p.locator('#wind-model').selectOption('fixed');await p.locator('#wind').selectOption(second||third||fourth||fifth||sixth||newHole?'calm':'wsw');await p.locator('#pin').selectOption(second||third||fourth||fifth||sixth||newHole?'centre':'rear-right');await p.locator('#start').click();
   await p.waitForFunction(()=>['playing','error'].includes(document.documentElement.dataset.labState),{},{timeout:90000});
   assert.equal(await p.locator('html').getAttribute('data-lab-state'),'playing',await p.locator('#setup-status').textContent());
   assert.match(await p.locator('#diagnostics').textContent(),newHole?new RegExp('tiplinks-coastal-corridor-'+n+'-g2 · 1\\.1\\.0 · tipdaily-engine-0\\.1\\.0'):sixth?/tiplinks-atlantic-window-g6 · 1\.5\.0 · tipdaily-engine-0\.1\.0/:fifth?/tiplinks-long-climb-g6 · 1\.5\.0 · tipdaily-engine-0\.1\.0/:fourth?/tiplinks-descent-g8 · 1\.7\.0 · tipdaily-engine-0\.1\.0/:third?/tiplinks-summit-g9 · 1\.8\.0 · tipdaily-engine-0\.1\.0/:second?/tiplinks-ascent-g10 · 1\.9\.0 · tipdaily-engine-0\.1\.0/:/tiplinks-opening-g9 · 1\.8\.0 · tipdaily-engine-0\.1\.0/);
   assert.equal(await p.locator('#hud-hole').textContent(),newHole?'Hole '+n+' · Par 4':sixth?'Hole 6 · Par 3':fifth?'Hole 5 · Par 5':fourth?'Hole 4 · Par 4':third?'Hole 3 · Par 3':second?'Hole 2 · Par 5':'Hole 1 · Par 4');
   assert.equal(await p.locator('#course-view').getAttribute('data-landscape-layers'),'9');
   const canvas=p.locator('#course-view');const pix=await canvas.screenshot();shots.push(pix);
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-'+viewport.width+'.png'});
   await p.locator('#expand-course').click();assert.equal(await p.locator('#expand-course').getAttribute('aria-pressed'),'true');await p.locator('#expand-course').click();
   await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');assert.ok(!pix.equals(await canvas.screenshot()),'flyover/green view changes canvas');
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-green-'+viewport.width+'.png'});
   await p.locator('#shot-view').click();await p.locator('#plan-view').click();assert.equal(await p.locator('#hole-plan').isVisible(),true);
   await p.waitForFunction(()=>Number(document.querySelector('#hole-plan').dataset.planScaleX)>0);
   for(const id of ['#map','#hole-plan']){
    const canvas=p.locator(id),sx=+await canvas.getAttribute('data-plan-scale-x'),sy=+await canvas.getAttribute('data-plan-scale-y');
    assert.ok(Math.abs(sx/sy-1)<.045,'true scale '+id+' '+sx+'/'+sy);
   }
   const planRect=await p.locator('#hole-plan').boundingBox(),closeRect=await p.locator('#close-plan').boundingBox();assert.ok(planRect.y+planRect.height<=closeRect.y+1,'button must not cover map');
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-plan-'+viewport.width+'.png'});
   assert.equal(await p.locator('.tiplinks-flag-identity').isVisible(),false);
   await p.locator('#close-plan').click();
   await p.locator('#club').selectOption(newHole?'3 Wood':sixth?'9 Iron':third?'6 Iron':'Driver');await p.locator('#technical summary').click();await p.locator('#manual').check();await p.locator('#test-power').evaluate((input,power)=>{input.value=power;input.dispatchEvent(new Event('input',{bubbles:true}))},third?'96':'100');await p.locator('#manual-strike').click();
   if(viewport.width===390){await p.waitForFunction(()=>document.documentElement.dataset.labState==='shot'&&Number(document.querySelector('#course-view').dataset.flightTrailPoints)>2,{},{timeout:30000});console.log('PASS active ball flight trail visible');}
   await p.waitForFunction(()=>['playing','complete','error'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent!=='0',{},{timeout:60000});
   assert.ok(['playing','complete'].includes(await p.locator('html').getAttribute('data-lab-state')),await p.locator('#shot-status').textContent());
   assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
   await p.locator('#last-shot-toggle').click();assert.equal(await p.locator('#shot-summary').isVisible(),true);
   assert.match(await p.locator('#shot-total').textContent(),/yd/);
   await p.locator('#last-shot-toggle').click();
   if(newHole){
    assert.equal(await p.locator('#lie').textContent(),'Fairway');await p.locator('#face-pin').click();
    const [club,power]=n===7?['3 Wood','100']:n===8?['GW','95']:['GW','90'];await p.locator('#club').selectOption(club);await p.locator('#test-power').evaluate((input,v)=>{input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}))},power);await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});assert.equal(await p.locator('#lie').textContent(),'Green');assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');assert.equal(await canvas.getAttribute('data-green-grid-visible'),'true');assert.match(await p.locator('#caddie-read').textContent(),/Uphill|Downhill|Mostly level/);console.log('PASS front-nine drive and approach H'+n);
   }
   if(second){
    // On the dogleg the normal settling logic aims at the elbow, not the hidden pin.
    await p.locator('#club').selectOption('GW');await p.locator('#test-power').evaluate(input=>{input.value='95';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});
    assert.equal(await p.locator('#lie').textContent(),'Fairway');assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
    assert.ok(!(await p.locator('#stroke-label').textContent()).includes('penalty'));console.log('PASS ascent drive and lay-up in same scene');
   }
   if(fourth){assert.equal(await p.locator('#lie').textContent(),'Fairway');await p.locator('#face-pin').click();await p.locator('#club').selectOption('8 Iron');await p.locator('#test-power').evaluate(input=>{input.value='90';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});assert.equal(await p.locator('#lie').textContent(),'Green');assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');console.log('PASS descent drive and approach on the same landscape');}
   if(fifth){
    assert.equal(await p.locator('#lie').textContent(),'Fairway');
    await p.locator('#club').selectOption('6 Iron');await p.locator('#test-power').evaluate(input=>{input.value='100';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});assert.equal(await p.locator('#lie').textContent(),'Fairway');
    await p.locator('#face-pin').click();await p.locator('#club').selectOption('5 Iron');await p.locator('#test-power').evaluate(input=>{input.value='95';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='3',{},{timeout:60000});assert.equal(await p.locator('#lie').textContent(),'Green');
    assert.ok(!(await p.locator('#stroke-label').textContent()).includes('penalty'));assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
    await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');assert.match(await p.locator('#green-read-text').textContent(),/ft.*Stimp 11/);await p.locator('#shot-view').click();
    console.log('PASS Long Climb drive, visible lay-up and third-shot green on the shared estate');
   }
   if(sixth){
    assert.equal(await p.locator('#lie').textContent(),'Green');assert.equal(await canvas.getAttribute('data-green-grid-visible'),'true');assert.equal(await p.locator('#club').inputValue(),'Putter');assert.match(await p.locator('#caddie-read').textContent(),/Uphill|Downhill|Mostly level/);assert.equal(await p.locator('#caddie-read').isVisible(),true);await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');
    assert.match(await p.locator('#green-read-text').textContent(),/ft.*Stimp 11/);await p.locator('#shot-view').click();
    console.log('PASS Atlantic Window short-iron approach and green read');
    if(viewport.width===390){
     // Build the published graph on a separate, bounded rendering canvas,
     // with an explicit diagnostic side-on camera (not the player flyover).
     const proof=await p.evaluate(async()=>{
      const [{clusterData},world,{createLabCatalog},{createRenderer,makeAtlas},{flyoverPath,flyoverCamera}]=await Promise.all([
       import('../tiplinks/cluster-v17.generated.mjs'),import('../tiplinks/architectural-standard-cluster-v14.mjs'),import('../construction/provider.mjs'),import('../engine/releases/0.1.0/index.mjs'),import('../gameplay/cameras.mjs')]);
      const cat=await createLabCatalog(clusterData),a=await cat.open({slug:'tiplinks-hole-6',teeId:'standard',pinId:'centre'}),v=world.clusterView(a,cat),m=world.modules.at(-1),atlas=makeAtlas(a.course,v),b=v.bounds;
      const q=m.fromWorld({x:100,y:0,z:220}),color=Array.from(atlas.getContext('2d').getImageData(Math.floor((q.x-b.minX)/(b.maxX-b.minX)*atlas.width),Math.floor((q.z-b.minZ)/(b.maxZ-b.minZ)*atlas.height),1,1).data);
      const c=document.createElement('canvas');c.style.cssText='position:fixed;left:-900px;top:0;width:390px;height:600px';document.body.append(c);
      const renderer=createRenderer(c,v.renderCourse,atlas,v,{sky:'clear',day:'2027-03-14'},{flagColor:a.geometry.flagColor}),path=flyoverPath(a.course,a.slot.teePosition),cam=world.coastalFlyoverCamera(6,a.course,path,.65,390/600),baseCam=flyoverCamera(a.course,path,.65,390/600);
      const aligned=cam.eye[0]===baseCam.eye[0]&&cam.eye[2]===baseCam.eye[2]&&JSON.stringify(cam.target)===JSON.stringify(baseCam.target);
      const diagnostic={eye:cam.eye,target:[q.x,q.y,q.z]};
      renderer.frame({...diagnostic,drone:true,ball:a.session.snapshot().round.ball,pin:a.slot.pinPosition});
      const gl=c.getContext('webgl'),pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let water=0;for(let i=0;i<pixels.length;i+=4){const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]];if(b>g+8&&g>r+18&&g<165&&b<200)water++}
      gl.getExtension('WEBGL_lose_context')?.loseContext();c.remove();return {aligned,color,water,waterLayers:v.waterLayers.length,plane:v.waterLayers[0].course.waterHeight};
     });
     assert.ok(proof.color[2]>proof.color[1]+9&&proof.color[2]>proof.color[0]+30,'ocean atlas mask');assert.equal(proof.waterLayers,1);assert.equal(proof.plane,-30);assert.ok(proof.aligned,'published flyover retains corridor framing');assert.ok(proof.water>200,'recognisable blue water from diagnostic seaward view '+JSON.stringify(proof));console.log('PASS actual Atlantic water shader and forward portrait flyover '+JSON.stringify(proof));
    }
   }
   if(third){assert.equal(await p.locator('#lie').textContent(),'Green');await p.waitForFunction(()=>Number(document.querySelector('#course-view').dataset.tipFlagMarks)>0);assert.ok(await p.locator('.tiplinks-flag-identity').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)));console.log('PASS Summit green and projected TIP shield');
    await p.locator('#flyover').click();await p.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');
    assert.match(await p.locator('#green-read-text').textContent(),/ft.*Stimp 11/);assert.ok(await p.locator('#slope-markers').isVisible());await p.locator('#shot-view').click();
    await p.locator('#face-pin').click();await p.locator('#club').selectOption('Putter');await p.locator('#test-power').evaluate(input=>{input.value='40';input.dispatchEvent(new Event('input',{bubbles:true}))});await p.locator('#manual-strike').click();
    await p.waitForFunction(()=>['playing','complete'].includes(document.documentElement.dataset.labState)&&document.querySelector('#strokes').textContent==='2',{},{timeout:60000});
    assert.ok(!(await p.locator('#stroke-label').textContent()).includes('penalty'));assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');console.log('PASS Summit Green View read and putt');
   }
   await p.locator('#face-pin').click();assert.equal(await canvas.getAttribute('data-flight-trail-points'),'0');
   if(process.env.TIPLINKS_SCREENSHOTS)await p.screenshot({path:process.env.TIPLINKS_SCREENSHOTS+'/'+slug+'-rest-'+viewport.width+'.png'});
   console.log('PASS no retained 3D trail after shot; Patchman retained');
   await p.locator('#leave').click();await p.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
  }
  assert.equal(shots.length,9);assert.ok(!shots[0].equals(shots[1]),'two distinct holes');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();console.log('PASS TIPLinks hole rendering, HUD/plan/green/fullscreen/shot/Patchman/isolation '+viewport.width+'×'+viewport.height);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
