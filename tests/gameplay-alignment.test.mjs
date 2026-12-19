import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Controls,Execution,ShortGame,Physics,Wind} from '../engine/releases/0.1.0/index.mjs';
import {swingClock,fitPull,wrapHeading,frameClock} from '../gameplay/swing.mjs';
import {caddieMessage,puttingRead,landingRead,patchmanDistances} from '../gameplay/reads.mjs';
import {flyoverPath,flyoverCamera,puttingGreenCamera} from '../gameplay/cameras.mjs';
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
