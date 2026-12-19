import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,setupFor,ENGINE,PROVIDER,REALM} from '../construction/provider.mjs';
import {authorGeometry,validateGeometry,validatePlacements,slopeAt,surfaceAt,groundAt,transformPoint} from '../construction/geometry.mjs';
import {createRound,Physics,Wind} from '../engine/releases/0.1.0/index.mjs';
const source=C.parseContractJSON(await readFile(new URL('../construction/holes.json',import.meta.url),'utf8'));
const data=await compileLabs(source),catalog=await createLabCatalog(data);
const open=(slug='elevation-lab',over={})=>catalog.open({slug,teeId:'standard',pinId:'centre',...over});
const cmd=(a,club,power,heading,extra={})=>({holeId:a.slot.holeId,club,power,heading,position:0,...extra});
const clone=structuredClone;
test('compiler yields deterministic original geometry, distinct course ids and alternate pinned revision',async()=>{
 assert.deepEqual(await compileLabs(source),data);assert.equal(data.packages.length,4);assert.equal(data.artifacts.length,2);
 assert.equal(new Set(data.packages.map(x=>x.manifest.courseId)).size,2);
 for(const p of data.packages){await C.assertCompatible(p,ENGINE,PROVIDER);assert.equal(p.manifest.purpose,'playable');assert.deepEqual(p.manifest.modes.filter(m=>m.available).map(m=>m.modeId),['choose-hole']);assert.equal(p.manifest.layouts[0].slots[0].localNumber,1)}
 for(const [sha,bytes] of data.artifacts){assert.equal(await C.sha256Bytes(new TextEncoder().encode(bytes)),sha);assert.ok(bytes.length<1024*1024);assert.equal(validateGeometry(C.parseContractJSON(bytes)).format,'tipdaily-geometry/1.0.0')}
});
test('alternate tee, three pins, configured conditions, fixed preview realm and practice-only context',async()=>{
 for(const item of catalog.list){for(const tee of item.tees)for(const pin of item.pins){const a=await open(item.slug,{teeId:tee.teeId,pinId:pin.pinId});assert.equal(a.slot.teeId,tee.teeId);assert.equal(a.slot.pinId,pin.pinId);assert.deepEqual(a.slot.pinPosition,pin.position);assert.equal(a.context.context.kind,'practice');assert.deepEqual(a.context.context.realm,REALM);assert.equal(a.context.context.competition,undefined);assert.equal(a.conditions.snapshot.source,'configured');assert.equal(a.session.snapshot().round.ball.x,tee.position.x);assert.equal(a.session.snapshot().round.ball.y,tee.position.y+Physics.ballRadius);assert.ok(slopeAt(a.geometry,pin.position.x,pin.position.z)<=.03)}}
});
test('geometry loader rejects altered package, artifact, trust, scope, incompatible provider and missing version',async()=>{
 for(const change of [d=>d.packages[0].manifest.displayName='tampered',d=>d.admitted[0].manifestSha256='0'.repeat(64),d=>d.artifacts[0][1]+=' ',d=>d.artifacts.pop(),d=>d.packages.push(d.packages[0])]){const d=clone(data);change(d);await assert.rejects(()=>createLabCatalog(d))}
 await assert.rejects(()=>catalog.open({slug:'unknown',teeId:'standard',pinId:'centre'}),/unknown/);
 await assert.rejects(()=>open('elevation-lab',{pinId:'outside'}),/invalid/);
 await assert.rejects(()=>open('elevation-lab',{stimp:20}),/invalid/);
 const replacement=clone(data);const m=clone(replacement.packages[0].manifest);m.engine.providerId='unknown-provider';replacement.packages[0]=await C.sealPackage(m);replacement.admitted[0].manifestSha256=replacement.packages[0].manifestSha256;await assert.rejects(()=>createLabCatalog(replacement),/provider/);
});
test('geometry semantics reject incomplete grid, malformed polygon, ambiguous hazard and untrusted path or material',()=>{
 const original=authorGeometry(source[0]);for(const change of [g=>g.heightfield.cm.pop(),g=>g.heightfield.cm[20]=Infinity,g=>g.surfaces.green[0][1]=g.surfaces.green[0][0],g=>g.surfaces.green[0]=[[125,-10],[158,12],[125,9],[158,-11]],g=>g.surfaces.sand[0]=g.surfaces.green[0],g=>g.paths.push({width:2,points:[[125,0],[155,0]]}),g=>g.surfaces.foo=[],g=>g.format='unknown',g=>g.trees[0].x=9999]){const g=clone(original);change(g);assert.throws(()=>validateGeometry(g),/Geometry/)}
});
test('invalid pin edge, wrong elevation and tee material fail placement validation',()=>{
 const g=authorGeometry(source[0]),h=data.packages[0].manifest.holes[0];for(const change of [x=>x.pins[0].position.x=12,x=>x.pins[0].position.y+=1,x=>x.tees[0].position.x=100,x=>x.pins[0].placementConstraintRef='bogus']){const copy=clone(h);change(copy);assert.throws(()=>validatePlacements(g,copy),/Geometry/)}
});
test('known locations sample each material; heightfield continuous and matches the exact renderer triangle interpolation',()=>{
 const g=authorGeometry(source[1]);for(const [x,z,expected] of [[0,0,'tee'],[100,0,'fairway'],[100,45,'rough'],[351,20,'green'],[329,18,'surround'],[205,34,'sand'],[167,-35,'water'],[115,55,'path']])assert.equal(surfaceAt(g,x,z),expected);
 const t=g.heightfield;let worst=0;for(let j=0;j<t.nz-1;j++)for(let i=0;i<t.nx-1;i++){const k=j*t.nx+i;worst=Math.max(worst,Math.abs(groundAt(g,g.bounds.minX+i+.75,g.bounds.minZ+j+.25)-(t.cm[k]+(t.cm[k+1]-t.cm[k])*.75+(t.cm[k+t.nx+1]-t.cm[k+1])*.25)/100))}assert.ok(worst<=1e-9,'mesh discrepancy '+worst);
 assert.ok(groundAt(g,167,-35)<=g.waterLevel+.02);assert.ok(groundAt(g,351,20)>groundAt(g,0,0));
 const a=authorGeometry(source[0]);assert.ok(groundAt(a,142,0)-groundAt(a,0,0)>3.5);
});
test('wind-to vectors, Stimp 9–14 and precipitation map to exact existing engine setup',async()=>{
 for(const wind of ['calm','cross','head','tail'])for(const stimp of [9,10,11,12,13,14]){const a=await open('progression-lab',{wind,stimp,precipitation:'wet'}),v=Wind.createWind(a.setup.windProfile).sample(0,0),s=a.conditions.snapshot.windVector;assert.ok(Math.hypot(v.x-s.x,v.z-s.z)<1e-9);assert.equal(Physics.greenStimp(a.setup.greenSpeed),stimp)}
 const a=await open();const s=clone(a.conditions.snapshot);s.windVector.y=1;assert.throws(()=>setupFor(a.slot,s),/unsupported/);
});
test('future rigid transform preserves coordinates, scale, and orientation round trip',()=>{
 const p={x:20,y:4,z:10},t={yawRadians:Math.PI/2,translation:{x:100,y:3,z:50}},q=transformPoint(p,t);assert.ok(Math.abs(q.x-90)<1e-10&&Math.abs(q.z-70)<1e-10&&q.y===7);const r=transformPoint(q,t,true);assert.ok(Math.hypot(r.x-p.x,r.y-p.y,r.z-p.z)<1e-10)
});
test('independent lab contexts reject wrong hole, and replay of accepted commands is atomic',async()=>{
 const a=await open(),b=await open('progression-lab'),b0=b.session.snapshot(),s=a.session.snapshot();assert.throws(()=>b.session.play(cmd(a,'6 Iron',1,0)),/scope/);assert.throws(()=>a.session.play(cmd(a,'6 Iron',.9999,0)),/Invalid/);assert.deepEqual(a.session.snapshot(),s);
 const path=a.session.play(cmd(a,'6 Iron',1,0));assert.ok(path.complete);assert.equal(path.round.strokes,1);assert.deepEqual(b.session.snapshot(),b0);assert.notEqual(path.contextRef.contextSha256,b0.contextRef.contextSha256);
 const replay=await open();assert.deepEqual(replay.session.play(path.shots[0]),path)
});
test('authoritative session and per-tick rendering replay settle identically on both real packages',async()=>{
 for(const slug of ['elevation-lab','progression-lab']){const a=await open(slug),before=a.session.snapshot(),command={...cmd(a,slug==='elevation-lab'?'7 Iron':'Driver',.98,.025),releaseTick:before.round.windTick,shotType:''},after=a.session.play(command),r=a.animationRound(before,command);let ticks=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&ticks++<21600)r.step();assert.deepEqual(r.state,after.round);assert.ok(ticks<21600);assert.ok(after.round.history[0].metrics.carry>70);assert.equal(after.round.penalties,0)}
});
test('existing round penalizes out-of-bounds once and returns the original tee',async()=>{const a=await open('progression-lab'),r=a.session.play(cmd(a,'Driver',1,Math.PI/2));assert.equal(r.shots[0].outcome.outcome,'out');assert.equal(r.round.penalties,1);assert.equal(r.round.strokes,2);assert.equal(r.round.ball.x,a.slot.teePosition.x);assert.equal(r.round.ball.z,a.slot.teePosition.z)});
test('existing physics detects water and tree contact on constructed geometry',async()=>{
 const a=await open('progression-lab'),course=a.course;const water=Physics.newBall({x:167,z:-35},course.ground);Object.assign(water,{mode:'air',vy:-1,lift:0,curve:0,spin:0,roll:1,time:1});Physics.advance(water,course,{pin:null,wind:{x:0,z:0},greenSpeed:1},Physics.stepTime);assert.equal(water.mode,'water');
 const tree=course.obstacles.find(o=>o.kind==='tree trunk'),p={x:tree.center.x-.4,z:tree.center.z},ball=Physics.newBall(p,course.ground);Object.assign(ball,{mode:'air',y:tree.center.y,vx:60,vy:0,vz:0,lift:0,curve:0,spin:0,roll:1,time:1});for(let i=0;i<4;i++)Physics.advance(ball,course,{pin:null,wind:{x:0,z:0},greenSpeed:1},Physics.stepTime);assert.equal(ball.obstacle,'tree trunk')
});
test('two complete tee-to-cup runs use the same engine, including fairway approach and a green putt',async()=>{
 const a=await open(),b=await open('progression-lab');
 let s=a.session.play(cmd(a,'7 Iron',.98,.020000000000000004));assert.equal(s.round.penalties,0);assert.equal(a.course.surface(s.round.ball.x,s.round.ball.z),'green');
 s=a.session.play(cmd(a,'Putter',.4875,-.4593125616746903));assert.equal(s.complete,true);assert.equal(s.round.strokes,2);assert.equal(s.results[0].par,3);
 let q=b.session.play(cmd(b,'Driver',1,.07191851060241512));assert.equal(b.course.surface(q.round.ball.x,q.round.ball.z),'fairway');
 q=b.session.play(cmd(b,'8 Iron',1,.02762817479567297));assert.equal(q.complete,true);assert.equal(q.round.strokes,2);assert.equal(q.results[0].par,4);
 for(const [slug,done] of [['elevation-lab',s],['progression-lab',q]]){const replay=await open(slug);for(const stroke of done.shots)replay.session.play(stroke);assert.deepEqual(replay.session.snapshot(),done)}
});
test('water shot is charged once and returns to original tee with existing stroke-and-distance semantics',async()=>{const a=await open('progression-lab'),q=a.session.play(cmd(a,'4 Hybrid',.9,Math.atan2(-35,167)));assert.equal(q.shots[0].outcome.outcome,'water');assert.equal(q.round.penalties,1);assert.equal(q.round.strokes,2);assert.equal(q.round.ball.x,a.slot.teePosition.x);assert.equal(q.round.teed,true)});
test('focused short-game behavior uses constructed sand, fringe, cross slope and exact Stimp profiles',async()=>{
 const a=await open(),r=createRound(a.course,a.setup);
 const place=(x,z)=>{r.state.ball=Physics.newBall({x,z},a.course.ground);r.state.teed=false;r.state.strokes=0;r.state.history=[];r.state.complete=false;};
 const settle=()=>{let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600)};
 place(123,-26);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',.45,.7,0));settle();assert.equal(r.state.history[0].metrics.startingLie,'sand');
 place(121,0);assert.equal(r.getLie().surface,'surround');assert.ok(r.hit('SW',.4,0,0,'chip-sit'));settle();assert.equal(r.state.history[0].metrics.shotType,'Chip & Sit');
 place(142,-6);assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',.45,Math.PI/2,0));settle();const up=r.state.history[0].metrics.total;
 place(142,6);assert.ok(r.hit('Putter',.45,-Math.PI/2,0));settle();const down=r.state.history[0].metrics.total;assert.notEqual(up,down);
});
test('future topology validates separate transformed footprints; rejects overlaps and unknown routing references',async()=>{
 const {validateTopology}=await import('../construction/geometry.mjs');
 const nodes=source.map((s,i)=>({holeId:s.holeId,bounds:s.bounds,transform:{yawRadians:0,translation:{x:i*500,y:0,z:0}}}));
 assert.ok(validateTopology(nodes,[[nodes[0].holeId,nodes[1].holeId]]));
 const bad=clone(nodes);bad[1].transform.translation.x=50;assert.throws(()=>validateTopology(bad,[]),/overlap/);assert.throws(()=>validateTopology(nodes,[[nodes[0].holeId,'absent']]),/unknown/);
});
