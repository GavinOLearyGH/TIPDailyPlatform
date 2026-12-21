import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Controls,Execution,ShortGame,Physics,Wind} from '../engine/releases/0.1.0/index.mjs';
import {swingClock,fitPull,wrapHeading,frameClock} from '../gameplay/swing.mjs';
import {caddieMessage,puttingRead,landingRead,patchmanDistances,greenGridRegion} from '../gameplay/reads.mjs';
import {flyoverPath,flyoverCamera,puttingGreenCamera,shotViewCamera} from '../gameplay/cameras.mjs';
import {createVisuals} from '../engine/releases/0.1.0/core/visuals.mjs';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,setupFor} from '../construction/provider.mjs';
const src=JSON.parse(await readFile(new URL('../construction/holes.json',import.meta.url)));
const data=await compileLabs(src),catalog=await createLabCatalog(data);
const open=(slug='elevation-lab',extra={})=>catalog.open({slug,teeId:'standard',pinId:'centre',...extra});
const teed={id:'teed',surface:'tee',teed:true},fairway={id:'fairway',surface:'fairway',teed:false};
test('reference continuous timing clock preserves elapsed phase when changing pull power',()=>{
 const swing=swingClock({club:'Driver',lie:teed,overdrive:true},1000);
 swing.setPower(1,1200);assert.equal(swing.clock(1200),200);
 swing.setPower(1.1,1300);const elapsed=200+100*Execution.strikeRate(1);
 assert.equal(swing.power,1.1);assert.equal(swing.clock(1300),elapsed);
 assert.equal(swing.position(1500),Execution.strikePosition(elapsed+200*Execution.strikeRate(1.1)));
 assert.equal(swingClock({club:'7 Iron',lie:teed},0).setPower(1.1,20),1);
});
test('precision and chip timing use pinned selected-lie rates; putter has no strike timing',()=>{
 const precise=swingClock({club:'LW',lie:fairway,precision:true},0);precise.setPower(.8,0);
 assert.equal(precise.clock(100),100*Execution.strikeRate(.8,true,'fairway'));
 const chip=swingClock({club:'SW',lie:fairway,shotType:'chip-spin'},0);chip.setPower(.7,0);
 assert.equal(chip.clock(100),100*ShortGame.chipTiming('chip-spin',.7,fairway).rate);
 const putt=swingClock({club:'Putter',lie:fairway},0);putt.setPower(.5249,0);
 assert.equal(putt.power,Controls.shotPower(.5249));assert.equal(putt.position(876),0);
});
test('pull travel stays reachable and reserves original driver detent only when possible',()=>{
 for(const bottom of [400,620,900]){
  const p=fitPull({y:bottom-90,travel:150},bottom,true);
  assert.equal(p.overdrive,true);assert.ok(p.y+p.travel+26<=bottom-8);
  assert.equal(Controls.ballPullPower(p,p.y+p.travel,false,true),1);
  assert.equal(Controls.ballPullPower(p,p.y+p.travel+26,false,true),1.1);
  const iron=fitPull({y:bottom-90,travel:150},bottom,false);
  assert.equal(iron.overdrive,undefined);assert.equal(Controls.ballPullPower(iron,iron.y+iron.travel,false,false),1);
 }
 assert.ok(Math.abs(wrapHeading(7)-Math.atan2(Math.sin(7),Math.cos(7)))<1e-12);
});
test('gust-v3 sealed practice condition, fixed compatibility and replay exact at actual release tick',async()=>{
 for(const slug of ['elevation-lab','progression-lab']){
  const a=await open(slug,{wind:'cross',windModel:'gust-v3'}),b=await open(slug,{wind:'cross',windModel:'fixed'});
  assert.equal(a.conditions.snapshot.windModel.id,'gust-v3');assert.equal(a.setup.windProfile.windModel,Wind.windModel);
  assert.notEqual(a.context.contextSha256,b.context.contextSha256);
  const w=Wind.createWind(a.setup.windProfile);assert.notDeepEqual(w.sample(0),w.sample(15));
  const before=a.session.snapshot(),cmd={holeId:before.holeId,club:slug==='elevation-lab'?'7 Iron':'Driver',power:.8,heading:0,position:0,shotType:'',releaseTick:1441};
  const r=a.animationRound(before,cmd),after=a.session.play(cmd);
  while(['air','roll','drop'].includes(r.state.ball.mode))r.step();
  assert.deepEqual(r.state,after.round);assert.equal(after.shots[0].outcome.metrics.wind.releaseTick,1441);
  const sample=w.sample(1441*Physics.stepTime);assert.equal(after.shots[0].outcome.metrics.wind.x,sample.x);assert.equal(after.shots[0].outcome.metrics.wind.z,sample.z);
  const invalid=structuredClone(a.conditions.snapshot);invalid.windModel.version='9.0.0';assert.throws(()=>setupFor(a.slot,invalid),/unsupported/);
 }
});
test('course-neutral green readings and Patchman report measured slope and existing shot metrics',async()=>{
 const c={surface:()=> 'green',ground:(x,z)=>x*.02+z*.01},ball={x:0,z:0},pin={x:8,z:0};
 assert.equal(caddieMessage(c,{ball,pin,club:'Putter'}),'Uphill · Right to left');
 const read=puttingRead(ball,pin,c.ground);assert.equal(read.slopes.length,3);assert.ok(read.slopes.every(x=>x.degrees==='1.3'&&x.downhill));
 const a=await open(),p=a.slot.pinPosition,b=a.slot.teePosition;
 const landing=landingRead(b,p,a.course.ground,{bounds:a.course.greenBounds,contains:(x,z)=>a.course.surface(x,z)==='green'});
 assert.equal(landing.slopes.length,3);
 const snapshot=a.session.snapshot();const result=a.session.play({holeId:snapshot.holeId,club:'6 Iron',power:1,heading:0,position:0,releaseTick:0});
 const metrics=result.shots[0].outcome.metrics;assert.equal(patchmanDistances(metrics).total,(metrics.total/.9144).toFixed(1)+' yd');
});
test('flyover and green read cameras derive only from each constructed package, finite across mobile aspects',async()=>{
 for(const slug of ['elevation-lab','progression-lab']){
  const a=await open(slug),b=a.slot.teePosition,p=a.slot.pinPosition,path=flyoverPath(a.course,b);
  assert.ok(path.length>100);const center=path.center,zero=flyoverPath(a.course,center,{direct:true});assert.equal(zero.length,0);assert.equal(zero.grade(0),a.course.ground(center.x,center.z));
  for(const aspect of [.48,1,2])for(const progress of [0,.25,.5,.99,1]){const camera=flyoverCamera(a.course,path,progress,aspect);assert.ok([...camera.eye,...camera.target].every(Number.isFinite))}
  const camera=puttingGreenCamera({x:p.x-2,z:p.z},p,a.course.ground,.48,0);assert.ok(camera.eye[1]>camera.target[1])
 }
});

test('low frame rate accrues every simulation tick and retains catch-up debt, with hidden pause',()=>{
 const clock=frameClock(0,Physics.stepTime);
 assert.equal(clock.advance(1000),240);
 assert.equal(clock.advance(2000),240);
 assert.equal(clock.advance(6000),720);
 assert.equal(clock.advance(6000),240);
 clock.pause(10000);assert.equal(clock.advance(11000),240);
 assert.equal(clock.advance(20000,19000),240);
});


test('actual cached grid mesh and every animated flow phase leave the cup and rim uncovered',()=>{
 const ground=(x,z)=>.025*x+.013*z;
 const course={greenBounds:{minX:-5,maxX:5,minZ:-5,maxZ:5},ground,surface:(x,z)=>Math.abs(x)<=5&&Math.abs(z)<=5?'green':'fringe'};
 // Inspect actual engine triangles, not just the region predicate. Testing
 // all projected triangle edges includes a stroke that crosses the cup
 // despite having both endpoints outside it.
 const clearance=(verts,pin)=>{
  let min=Infinity;
  for(let i=0;i<verts.length;i+=18){
   const points=[0,6,12].map(j=>[verts[i+j]-pin.x,verts[i+j+2]-pin.z]);
   const cross=points.map(([x,z],j)=>{const [u,v]=points[(j+1)%3];return x*v-z*u});
   if(cross.every(v=>v>=0)||cross.every(v=>v<=0))return 0;
   for(let j=0;j<3;j++){
    const [x,z]=points[j],[u,v]=points[(j+1)%3],dx=u-x,dz=v-z;
    const t=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
    min=Math.min(min,Math.hypot(x+t*dx,z+t*dz));
   }
  }
  return min;
 };
 for(const pin of [{x:0,z:0},{x:.25,z:0},{x:.15,z:.22},{x:1.92,z:2.21}]){
  let staticGrid,dynamic;
  const gl={bindBuffer(){},bufferData(_,v){dynamic=v}};
  const visuals=createVisuals({gl,uniform:{},draw(){},buffer(arr){staticGrid=arr;return {}},mobile:()=>1,ground,surface:course.surface,greenBounds:course.greenBounds});
  const region=greenGridRegion(course,pin);
  assert.equal(region.contains(pin.x,pin.z),false);assert.equal(region.contains(6,0),false);assert.equal(region.contains(-4,-4),true);
  for(let tick=0;tick<108;tick++){
   // Omit the real cup and ball to isolate the mesh and stream vertices.
   visuals.drawFrame({ball:{mode:'holed'},gridTick:tick,gridRegion:region});
   assert.ok(staticGrid.length>0&&dynamic.length>0);
   assert.ok(clearance(staticGrid,pin)>.10,'static grid crosses cup collar');
   assert.ok(clearance(dynamic,pin)>.10,'animated stream crosses cup collar');
  }
 }
});

test('reference shot camera retains putting setup during release and smoothly follows without moving the ball',()=>{
 const ground=()=>0,ball={x:0,y:.022,z:0,mode:'rest',time:0},heading=0;
 const input={ball,ground,heading,putting:true,active:false,elapsed:0};
 const initial=shotViewCamera(input);assert.deepEqual(initial,Controls.shotCamera(ball,ground,heading,true,false));
 const moving={...ball,x:.2,mode:'roll',time:.2};
 const early=shotViewCamera({...input,ball:moving,active:true,previous:initial,elapsed:0.05});
 const desired=Controls.shotCamera(moving,ground,heading,true,false);
 assert.ok(early.eye[0]>initial.eye[0]&&early.eye[0]<desired.eye[0]);
 const followBall={...moving,time:.4};const following=Controls.shotCamera(followBall,ground,heading,true,true);
 const next=shotViewCamera({...input,ball:followBall,active:true,previous:early,elapsed:.05});
 assert.ok(next.eye[0]>following.eye[0]&&next.eye[0]<early.eye[0]);
 assert.deepEqual(shotViewCamera({...input,ball:followBall,active:true,previous:early,elapsed:2}).eye.map(x=>+x.toFixed(5)),following.eye.map(x=>+x.toFixed(5)));
 assert.deepEqual(ball,{x:0,y:.022,z:0,mode:'rest',time:0});
});

test('iron flight, green roll, putt, and driver maintain exact calibrated tick counts and outcomes',async()=>{
 for(const [slug,commands] of [['elevation-lab',[['6 Iron',.92,{air:1170,roll:1888}],['Putter',.24,{roll:465}]]],['progression-lab',[['Driver',.9,{air:1227,roll:604}]]]]){
  const a=await open(slug);
  for(const [club,power,expected] of commands){
   const before=a.session.snapshot(),b=before.round.ball,p=a.slot.pinPosition;
   const cmd={holeId:before.holeId,club,power,heading:Math.atan2(p.z-b.z,p.x-b.x),position:0,shotType:'',releaseTick:before.round.windTick};
   const result=a.session.play(cmd),r=a.animationRound(before,cmd),phases={};
   // Simulate a variable-rate renderer; the replay clock catches up to
   // visible time even after a stall beyond the old 3s budget.
   const clock=frameClock(0,Physics.stepTime,21600);
   let elapsed=0,frame=0;
   while(['air','roll','drop'].includes(r.state.ball.mode)){
    elapsed+=[16,42,90,250,3250,17,33][frame++%7];
    let budget=clock.advance(elapsed);
    while(budget-->0&&['air','roll','drop'].includes(r.state.ball.mode)){
     const mode=r.state.ball.mode;phases[mode]=(phases[mode]??0)+1;r.step();
    }
   }
   assert.deepEqual(phases,expected);assert.deepEqual(r.state,result.round);
  }
 }
});
