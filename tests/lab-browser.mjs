import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
import {Execution} from '../engine/releases/0.1.0/index.mjs';
import {fitPull} from '../gameplay/swing.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 // Exercise the normal-motion renderer too: the software WebGL runner is
 // deliberately a useful low-FPS regression for the visible elapsed clock.
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference',serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'lab/index.html');await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
 await page.locator('#wind-model').selectOption('fixed');await page.locator('#start').click();
 await page.waitForFunction(()=>document.documentElement.dataset.labState==='playing');
 // Compare actual rendered pixels, not simply a scheduled callback. Green
 // View's camera and labels are settled, so only downhill-flow marks move.
 const gridPixels=()=>page.locator('#course-view').screenshot({animations:'allow'});
 const checkGrid=async(label,moving)=>{
  const first=await gridPixels();
  await page.waitForTimeout(550);
  const next=await gridPixels();
  assert.equal(first.equals(next),!moving,label+' canvas pixels '+(moving?'must change':'must remain static'));
 };
 const openGreen=async(id)=>{await page.locator(id).click();await page.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green')};
 await openGreen('#green-view');await checkGrid('Tee Green View',true);assert.equal(await page.locator('#strokes').textContent(),'0');await page.locator('#shot-view').click();
 await openGreen('#flyover');await checkGrid('Settled flyover Green View',true);assert.equal(await page.locator('#strokes').textContent(),'0');await page.locator('#shot-view').click();
 await page.emulateMedia({reducedMotion:'reduce'});
 await openGreen('#green-view');await checkGrid('Reduced-motion Green View',false);await page.locator('#shot-view').click();
 // Measure the actual browser playback from the shot-state transition to
 // the accepted result; include frame counts to detect instant settlement.
 const timedShot=async(expectedMs,label)=>{
  await page.evaluate(()=>{
   window.shotTiming=null;
   let start,frames=0,last,maxGap=0;
   const sample=now=>{if(start===undefined||window.shotTiming)return;frames++;if(last!==undefined)maxGap=Math.max(maxGap,now-last);last=now;requestAnimationFrame(sample)};
   const observer=new MutationObserver(()=>{
    const state=document.documentElement.dataset.labState;
    if(state==='shot'&&start===undefined){start=performance.now();requestAnimationFrame(sample)}
    else if(start!==undefined&&['playing','complete','error'].includes(state)){
     window.shotTiming={duration:performance.now()-start,frames,maxGap};observer.disconnect();
    }
   });
   observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-lab-state']});
  });
  await page.locator('#manual-strike').click();
  await page.waitForFunction(()=>window.shotTiming!==null,{},{timeout:45000});
  const timing=await page.evaluate(()=>window.shotTiming);
  assert.ok(timing.duration>=expectedMs-150&&timing.duration<expectedMs+2500,label+' expected '+expectedMs+'ms, '+JSON.stringify(timing));
  assert.ok(timing.frames>=5,label+' should show successive frames: '+JSON.stringify(timing));
  console.log('PASS '+label+' — simulated '+expectedMs+'ms, browser '+Math.round(timing.duration)+'ms, '+timing.frames+' frames, maximum frame gap '+Math.round(timing.maxGap)+'ms');
 };
 await page.emulateMedia({reducedMotion:'no-preference'});
 // A deterministic 92% 6-iron lands on the synthetic par-3 green without
 // holing. Exercise the putting grid and dedicated view from a real lie.
 await page.locator('#club').selectOption('6 Iron');await page.locator('#face-pin').click();await page.locator('#technical summary').click();await page.locator('#manual').check();
 await page.locator('#test-power').evaluate(input=>{input.value='92';input.dispatchEvent(new Event('input',{bubbles:true}))});
 await timedShot(3058/240*1000,'6-iron flight and green roll');
 assert.equal(await page.locator('html').getAttribute('data-lab-state'),'playing',await page.locator('#shot-status').textContent());
 assert.equal(await page.locator('#lie').textContent(),'Green');assert.equal(await page.locator('#club').inputValue(),'Putter');assert.equal(await page.locator('#strokes').textContent(),'1');
 const remaining=await page.locator('#distance').textContent();
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('#face-pin-pulse').waitFor({state:'hidden'});
 await checkGrid('Ordinary putting view',true);
 await openGreen('#flyover');await checkGrid('Putting Green View',true);
 await page.locator('#shot-view').click();assert.equal(await page.locator('#distance').textContent(),remaining);assert.equal(await page.locator('#strokes').textContent(),'1');
 console.log('PASS animated Green View pixels — direct, settled flyover, putting, near-green shot, static reduced motion; no extra strokes');
 await page.locator('#face-pin').click();
 await page.locator('#test-power').evaluate(input=>{input.value='24';input.dispatchEvent(new Event('input',{bubbles:true}))});
 await timedShot(465/240*1000,'24% putt');
 assert.equal(await page.locator('html').getAttribute('data-lab-state'),'playing');
 assert.equal(await page.locator('#strokes').textContent(),'2');assert.equal(await page.locator('#lie').textContent(),'Green');
 await page.locator('#reset').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='playing'&&document.querySelector('#strokes').textContent==='0');
 await page.locator('#club').selectOption('6 Iron');await page.locator('#face-pin').click();await page.locator('#technical summary').click();await page.locator('#manual').check();
 await timedShot(1426/240*1000,'6-iron ace');
 assert.equal(await page.locator('html').getAttribute('data-lab-state'),'complete',await page.locator('#shot-status').textContent());
 assert.equal(await page.locator('#strokes').textContent(),'1');assert.deepEqual(errors,[]);
 console.log('PASS normal-motion WebGL replay — complete ace, visible elapsed engine clock');
 // On a real touch gesture, visit the 100% detent, then the Overdrive
 // extension. Verify both actual animations AND the unchanged engine widths.
 await page.locator('#leave').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
 await page.locator('[data-slug="progression-lab"]').click();await page.locator('#wind-model').selectOption('fixed');
 await page.locator('#start').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='playing');
 await page.locator('#club').selectOption('Driver');await page.locator('#expand-course').click();await page.locator('#face-pin').click();
 await page.locator('#ball-ring').waitFor({state:'visible'});
 const cdp=await context.newCDPSession(page);
 const g=await page.evaluate(()=>{const b=document.querySelector('#ball-ring').getBoundingClientRect(),c=document.querySelector('#course-view').getBoundingClientRect(),v=window.visualViewport;return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2),vh:v?.height??innerHeight,bottom:Math.min(c.bottom,(v?.offsetTop??0)+(v?.height??innerHeight))}});
 const pull=fitPull({y:g.y,travel:Math.max(110,Math.min(200,g.vh-g.y-20))},g.bottom,true);
 assert.ok(pull.overdrive,JSON.stringify(g));
 const touch=(kind,y)=>cdp.send('Input.dispatchTouchEvent',{type:kind,touchPoints:['touchStart','touchMove'].includes(kind)?[{x:g.x,y,radiusX:2,radiusY:2,id:1}]:[]});
 const readCues=()=>page.evaluate(()=>{
  const power=document.querySelector('#power'),panel=document.querySelector('#strike-panel'),zone=document.querySelector('#strike-zone'),perfect=document.querySelector('#strike-perfect');
  return {power:Number(power.getAttribute('aria-valuenow')),rail:power.className,panel:panel.className,zone:parseFloat(zone.style.width),perfect:parseFloat(perfect.style.width),perfectVisible:!perfect.hidden,
   railMotion:getComputedStyle(power).animationName,panelMotion:getComputedStyle(panel).animationName};
 });
 const expectWidths=(state,power,perfect)=>{
  assert.ok(Math.abs(state.zone-Execution.executionWindow('Driver',power,'teed')*100)<.0001,JSON.stringify(state));
  assert.ok(Math.abs(state.perfect-perfect*100)<.0001&&state.perfectVisible,JSON.stringify(state));
 };
 await page.evaluate(()=>{window.driverCues=[];document.addEventListener('animationstart',e=>{if(['power','strike-panel'].includes(e.target.id))window.driverCues.push(e.target.id+':'+e.animationName)})});
 await touch('touchStart',g.y);
 const detent=Math.round(g.y+pull.travel+5);
 await touch('touchMove',detent);
 await page.waitForFunction(()=>document.querySelector('#power').getAttribute('aria-valuenow')==='100'&&document.querySelector('#strike-panel').classList.contains('full-power'));
 await page.waitForFunction(()=>['power:full-power-pulse','strike-panel:full-power-pulse'].every(x=>window.driverCues.includes(x)));
 let feedback=await readCues();assert.equal(feedback.rail,'full-power');assert.equal(feedback.panel,'full-power');
 expectWidths(feedback,1,Execution.perfectTimingWindow('Driver',1,'teed'));
 await touch('touchMove',Math.floor(g.bottom-3));
 await page.waitForFunction(()=>document.querySelector('#power').getAttribute('aria-valuenow')==='110'&&document.querySelector('#strike-panel').classList.contains('overdrive'));
 await page.waitForFunction(()=>['power:overdrive-shake','strike-panel:overdrive-outline-pulse'].every(x=>window.driverCues.includes(x)));
 feedback=await readCues();assert.equal(feedback.rail,'overdrive');assert.equal(feedback.panel,'overdrive');
 expectWidths(feedback,1.1,Execution.perfectOverdriveWindow('Driver',1.1,'teed'));
 const sample=await page.evaluate(async()=>{
  const power=document.querySelector('#power'),panel=document.querySelector('#strike-panel');
  const shake=power.getAnimations().find(a=>a.animationName==='overdrive-shake'),pulse=panel.getAnimations().find(a=>a.animationName==='overdrive-outline-pulse');
  if(!shake||!pulse)return null;
  await Promise.all([shake.ready,pulse.ready]);
  shake.pause();pulse.pause();await Promise.all([shake.ready,pulse.ready]);
  shake.currentTime=37.5;pulse.currentTime=250;
  const a={transform:getComputedStyle(power).transform,shadow:getComputedStyle(panel).boxShadow};
  shake.currentTime=112.5;pulse.currentTime=0;
  const b={transform:getComputedStyle(power).transform,shadow:getComputedStyle(panel).boxShadow};
  shake.play();pulse.play();
  return {a,b};
 });
 assert.ok(sample&&sample.a.transform!==sample.b.transform&&sample.a.shadow!==sample.b.shadow,JSON.stringify(sample));
 const marker=await page.locator('#strike-marker').evaluate(n=>n.style.left);
 await page.waitForFunction(marker=>document.querySelector('#strike-marker').style.left!==marker,marker);
 // Returning to the detent re-arms the gold cue; no shot is committed.
 await page.evaluate(()=>window.driverCues=[]);await touch('touchMove',detent);
 await page.waitForFunction(()=>['power:full-power-pulse','strike-panel:full-power-pulse'].every(x=>window.driverCues.includes(x)));
 await touch('touchMove',Math.floor(g.bottom-3));await page.waitForFunction(()=>document.querySelector('#strike-panel').classList.contains('overdrive'));
 await page.emulateMedia({reducedMotion:'reduce'});
 feedback=await readCues();assert.equal(feedback.railMotion,'none');assert.equal(feedback.panelMotion,'none');assert.equal(feedback.rail,'overdrive');
 expectWidths(feedback,1.1,Execution.perfectOverdriveWindow('Driver',1.1,'teed'));
 await touch('touchCancel',g.y);await page.waitForFunction(()=>document.querySelector('#power').getAttribute('aria-valuenow')==='0'&&document.querySelector('#strike-panel').hidden);
 feedback=await readCues();assert.equal(feedback.rail,'');assert.equal(feedback.panel,'');
 assert.equal(await page.locator('#strokes').textContent(),'0');
 assert.deepEqual(errors,[]);
 console.log('PASS 100% Driver and 110% Overdrive touch — both gold pulses, repeating shake and glow, unchanged calibrated stripes/marker, re-entry, reduced motion and cancellation');
 await context.close();
 for(const [width,height] of [[667,375],[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600]]){
  const mobile=width<=768,context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(()=>{window.storageCalls=[];for(const name of ['getItem','setItem','removeItem','clear','key']){const old=Storage.prototype[name];Storage.prototype[name]=function(...args){window.storageCalls.push(name);return old.apply(this,args)}}});
  const page=await context.newPage(),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=mobile?await context.newCDPSession(page):null;
  const pointer=(kind,x,y)=>mobile?cdp.send('Input.dispatchTouchEvent',{type:kind==='down'?'touchStart':kind==='move'?'touchMove':kind==='cancel'?'touchCancel':'touchEnd',touchPoints:['down','move'].includes(kind)?[{x,y,radiusX:2,radiusY:2,id:1}]:[]}):kind==='down'?(async()=>{await page.mouse.move(x,y);await page.mouse.down()})():kind==='move'?page.mouse.move(x,y):page.mouse.up();
  await page.goto(url+'lab/index.html');await page.waitForFunction(()=>['ready','error'].includes(document.documentElement.dataset.labState));assert.equal(await page.locator('html').getAttribute('data-lab-state'),'ready');
  const overflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+width);
  const state=()=>page.locator('html').getAttribute('data-lab-state');
  const playing=async()=>{await page.waitForFunction(()=>['playing','error'].includes(document.documentElement.dataset.labState));assert.equal(await state(),'playing',await page.locator('#setup-status').textContent())};
  const settle=async()=>{await page.waitForFunction(()=>['playing','complete','error'].includes(document.documentElement.dataset.labState));assert.notEqual(await state(),'error',await page.locator('#shot-status').textContent());assert.ok(Number(await page.locator('#strokes').textContent())>=1)};
  await overflow();assert.equal(await page.locator('.tip-app-header__row').evaluate(x=>Math.round(x.getBoundingClientRect().height)),64);
  const assertViewLayout=async(expanded)=>{
   const boxes=await page.evaluate(()=>{
    const box=selector=>{
     const el=document.querySelector(selector);if(!el||!el.getClientRects().length)return null;
     const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height};
    };
    return {stage:box('#stage'),header:box('.tip-app-header__row'),crest:box('.tip-app-header__mark'),map:box('#plan-view'),
     face:box('#face-pin'),green:box('#green-view'),fly:box('#flyover'),expand:box('#expand-course'),
     club:box('#club'),shot:box('#shot-type-control'),last:box('#last-shot-toggle'),
     enterIcon:box('.enter-fullscreen-icon'),exitIcon:box('.exit-fullscreen-icon'),viewport:{w:innerWidth,h:innerHeight}};
   });
   const {stage,header,crest,map,face,green,fly,expand,club,shot,last,enterIcon,exitIcon,viewport}=boxes;
   const near=(a,b)=>Math.abs(a-b)<=1;
   const overlap=(a,b)=>a&&b&&a.x<b.right-1&&a.right>b.x+1&&a.y<b.bottom-1&&a.bottom>b.y+1;
   const rail=[map,green,fly,expand].filter(Boolean);
   const debug=JSON.stringify({width,height,expanded,boxes});
   if(!expanded){assert.ok(near(header.x,stage.x)&&near(header.right,stage.right)&&near(crest.x,stage.x),debug)}
   else assert.ok(near(stage.x,0)&&near(stage.y,0)&&near(stage.w,viewport.w)&&near(stage.h,viewport.h),debug);
   for(const [i,b] of rail.entries()){
    assert.ok(near(b.x,map.x)&&near(b.right,map.right)&&b.x>stage.x+stage.w/2&&b.bottom<=stage.bottom+1&&b.h>=44,debug);
    if(i)assert.ok(b.y>=rail[i-1].bottom-1,debug);
    for(const shotControl of [club,shot,last])assert.ok(!overlap(b,shotControl),debug);
   }
   assert.ok(face.x<stage.x+stage.w/2&&face.right<map.x,debug);
   assert.equal(!!enterIcon,!expanded,debug);assert.equal(!!exitIcon,expanded,debug);
   assert.equal(await page.locator('#expand-course').getAttribute('aria-pressed'),String(expanded));
   assert.equal(await page.locator('#expand-course').getAttribute('aria-label'),expanded?'Exit fullscreen':'Fullscreen');
   assert.equal(await page.locator('#expand-course').getAttribute('title'),expanded?'Exit fullscreen':'Fullscreen');
  };
  for(const [slug,club] of [['elevation-lab','7 Iron'],['progression-lab','Driver']]){
   await page.locator('[data-slug="'+slug+'"]').click();await page.locator('#wind').selectOption(slug==='elevation-lab'?'calm':'cross');await page.locator('#wind-model').selectOption(slug==='elevation-lab'?'fixed':'gust-v3');
   await page.locator('#start').click();await playing();await overflow();
   await assertViewLayout(false);
   await page.locator('#expand-course').click();await assertViewLayout(true);
   await page.locator('#expand-course').click();await assertViewLayout(false);
   await page.locator('#expand-course').click();await page.keyboard.press('Escape');await assertViewLayout(false);
   assert.equal(await page.locator('#strokes').textContent(),'0');
   assert.match(await page.locator('#hud-hole').textContent(),/Hole 1 · Par [34]/);if(slug==='progression-lab')assert.match(await page.locator('#wind-text').textContent(),/mph/);assert.match(await page.locator('#distance').textContent(),/Pin /);
   assert.ok(await page.locator('#club option[value="'+club+'"]').textContent().then(s=>s.includes('yd')));
   await page.locator('#face-pin').click();
   const pixels=await page.locator('#course-view').evaluate(canvas=>{document.querySelector('#face-pin').click();const gl=canvas.getContext('webgl'),p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);const colors=new Set();for(let i=0;i<p.length;i+=64)colors.add(p[i]+','+p[i+1]+','+p[i+2]);return {colors:colors.size,error:gl.getError(),width:canvas.width,height:canvas.height}});
   assert.ok(pixels.colors>12&&pixels.error===0&&pixels.width>100&&pixels.height>100,JSON.stringify(pixels));
   await page.locator('#plan-view').click();assert.ok(await page.locator('#hole-plan').isVisible());await page.locator('#close-plan').click();
   await page.locator('#flyover').click();await page.waitForFunction(()=>document.querySelector('#stage').dataset.view==='green');assert.ok(await page.locator('#green-readout').isVisible());await page.locator('#shot-view').click();
   await page.locator('#club').selectOption(club);
   // Short landscape screens use the same dedicated full-screen control as players.
   if(height<=460){await page.locator('#expand-course').click();assert.equal(await page.locator('#expand-course').getAttribute('aria-pressed'),'true')}
   await page.locator('#face-pin').click();await page.locator('#ball-ring').waitFor({state:'visible'});
   const geometry=async()=>page.evaluate(()=>{const b=document.querySelector('#ball-ring').getBoundingClientRect(),c=document.querySelector('#course-view').getBoundingClientRect(),v=window.visualViewport;return {x:b.x+b.width/2,y:b.y+b.height/2,bottom:Math.min(c.bottom,(v?.offsetTop??0)+(v?.height??innerHeight)),c:{x:c.x,y:c.y,w:c.width,h:c.height}}});
   let g=await geometry();assert.ok(g.bottom-g.y>=26,JSON.stringify(g));
   // Cancellation and aim-away never commit a stroke.
   await pointer('down',g.x,g.y);await pointer('move',g.x,g.y+12);
   if(mobile)await pointer('cancel',g.x,g.y+12);else{await page.keyboard.press('Escape');await pointer('up',g.x,g.y+12)}
   assert.equal(await page.locator('#strokes').textContent(),'0');
   await page.locator('#face-pin').click();g=await geometry();
   await pointer('down',g.x,g.y);
   const end=Math.min(g.bottom-9,g.y+200);
   await pointer('move',g.x,end);
   await page.waitForFunction(()=>Number(document.querySelector('#power').getAttribute('aria-valuenow'))>=25);
   assert.ok(await page.locator('#strike-panel').isVisible());
   if(club==='Driver'&&g.bottom-g.y>=58){assert.ok(Number(await page.locator('#power').getAttribute('aria-valuenow'))>100);assert.ok(await page.locator('#strike-panel').evaluate(n=>n.classList.contains('overdrive')))}
   await pointer('up',g.x,end);await settle();
   const summary=page.locator('#last-shot-toggle'),panel=page.locator('#shot-summary');
   const assertPatchman=async()=>{
    assert.ok(await panel.isVisible());assert.equal(await summary.getAttribute('aria-expanded'),'true');
    const layout=await page.evaluate(()=>{
     const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
     const data=['shot-carry','shot-roll','shot-total'].map(id=>({rect:rect(id),text:document.getElementById(id).textContent}));
     return {panel:rect('shot-summary'),button:rect('last-shot-toggle'),stage:rect('stage'),anchorTop:document.querySelector('.last-shot-anchor').getBoundingClientRect().top,data,
      total:document.getElementById('last-shot-distance').textContent,detail:document.getElementById('shot-summary-detail').textContent,
      close:!!document.getElementById('close-summary'),controls:['club','shot-type-control'].filter(id=>!document.getElementById(id).hidden).map(rect)};
    });
    const {panel:p,button:b,stage:s,data,detail,total,close,controls}=layout,debug=JSON.stringify({width,height,layout});
    assert.ok(!close&&detail.includes('Shot ')&&data.every(d=>d.text!=='—')&&data[2].text===total,debug);
    assert.ok(p.width<=310.5&&p.width<s.width*.8&&p.height<=176.5,debug);
    assert.ok(Math.abs(p.right-b.right)<=1&&Math.abs(layout.anchorTop-p.bottom-6)<=1&&layout.anchorTop<=b.top+1,debug);
    assert.ok(p.left>=s.left&&p.right<=s.right&&p.top>=s.top&&p.bottom<=s.bottom,debug);
    assert.ok(data.every(d=>d.rect.left>=p.left&&d.rect.right<=p.right+1)&&data[0].rect.right<=data[1].rect.left+1&&data[1].rect.right<=data[2].rect.left+1,debug);
    assert.ok(controls.every(c=>p.bottom<=c.top+1||p.left>=c.right-1||p.right<=c.left+1||p.top>=c.bottom-1),debug);
   };
   const assertPatchmanClosed=async()=>{assert.ok(await panel.isHidden());assert.equal(await summary.getAttribute('aria-expanded'),'false')};
   await summary.click();await assertPatchman();await summary.click();await assertPatchmanClosed();
   await summary.click();await page.keyboard.press('Escape');await assertPatchmanClosed();assert.ok(await summary.evaluate(n=>document.activeElement===n));
   // The panel follows Last Shot on a live layout change (including
   // landscape's reserved rail); opening fullscreen also dismisses it.
   if(width===390&&height===844||width===1363){
    await summary.click();await assertPatchman();await page.locator('#expand-course').click();await assertPatchmanClosed();await assertViewLayout(true);
    await summary.click();await assertPatchman();await summary.click();await assertPatchmanClosed();await page.locator('#expand-course').click();
   }
   await assertViewLayout(height<=460);
   // Return from full-screen in short landscape.
   if(height<=460)await page.locator('#expand-course').click();
   await page.locator('#reset').click();await playing();assert.equal(await page.locator('#strokes').textContent(),'0');await assertViewLayout(false);
   // Preview-only controlled ace proves completion and result/reset through the public UI.
   if(slug==='elevation-lab'){
    await page.locator('#club').selectOption('6 Iron');await page.locator('#face-pin').click();await page.locator('#technical summary').click();await page.locator('#manual').check();
    await page.locator('#test-power').evaluate(input=>{input.value='100';input.dispatchEvent(new Event('input',{bubbles:true}))});
    await page.locator('#manual-strike').click();await settle();assert.equal(await state(),'complete');assert.equal(await page.locator('#strokes').textContent(),'1');assert.match(await page.locator('#result-score').textContent(),/1 stroke/);
    await page.locator('#again').click();await playing();
   }
   if(!mobile&&slug==='progression-lab'){await page.locator('#course-view').focus();await page.keyboard.down('Space');await page.waitForFunction(()=>Number(document.querySelector('#power').getAttribute('aria-valuenow'))>=25);await page.keyboard.up('Space');await settle();}
   await page.locator('#leave').click();await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready');
  }
  assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>window.storageCalls),[]);assert.ok(requests.every(x=>x.startsWith(url)),JSON.stringify(requests));
  await context.close();console.log('PASS '+width+' × '+height+' — both holes; '+(mobile?'touch':'pointer')+' pull/release, cancellation, tee overdrive, map, flyover, compact anchored Patchman, completion/reset, right-side rail, header alignment, fullscreen icons/toggle, isolation');
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
