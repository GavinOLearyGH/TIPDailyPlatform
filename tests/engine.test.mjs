import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {verifyEngine} from '../engine/testing/identity.mjs';
import {buildSyntheticEngineFixtures,openSyntheticEngineSession} from '../engine/testing/synthetic-provider.mjs';
import {runVectors,cases} from '../engine/testing/vector-suite.mjs';
import {createSession,createRound,createCourse,Physics,Visuals} from '../engine/releases/0.1.0/index.mjs';
const root=new URL('../engine/releases/0.1.0/',import.meta.url);
const load=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const actual=await runVectors(new URL('core/',root));
const {shots,...numerics}=actual;
for(const shot of shots)test('reference trajectory and settled round parity: '+shot.name,async()=>{
 const expected=await load('../engine/testing/vector-'+shot.name+'.json');
 assert.deepEqual(shot,expected);
});
test('reference timing, club calibration, wind, green resistance, terrain, controls and visual math parity',async()=>assert.deepEqual(numerics,await load('../engine/testing/reference-vectors.json')));
test('pinned engine source inventory, provenance and dependency closure; no live network/storage or legacy branding',async()=>{
 const release=await load('../engine/releases/0.1.0/manifest.json');
 const pin=await load('../engine/baseline.json');
 const provenance=await load('../engine/testing/provenance.json');
 assert.equal(provenance.referenceCommit,pin.commit);assert.equal(provenance.referenceBuild,pin.release);
 assert.equal((await verifyEngine()).artifactSha256,release.artifactSha256);
 for(const f of Object.keys(release.files)){
  const bytes=await readFile(new URL(f,root));const src=bytes.toString();
  assert.doesNotMatch(src,/\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|serviceWorker)\b|https?:\/\/|springhaven|tipmas/i,f);
  for(const m of src.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)){
   const to=new URL(m[1],new URL(f,root));
   assert.ok(to.href.startsWith(root.href)&&Object.hasOwn(release.files,to.href.slice(root.href.length)),m[1]);
  }
  if(f.startsWith('core/')){
   const source=pin.coreInventory.find(x=>x.path===f),r=provenance.extracted.find(x=>x.path===f);
   assert.equal(r.referenceGitBlobSha,source.gitBlobSha);
   if(r.status==='byte-identical')assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),source.gitBlobSha);
  }
 }
 for(const [f,sha] of Object.entries(provenance.vectorSha256))assert.equal(createHash('sha256').update(await readFile(new URL('../engine/testing/'+f,import.meta.url))).digest('hex'),sha);
});
const fixtures=await buildSyntheticEngineFixtures();
const shot=x=>({holeId:x.holeId,club:'Putter',power:.215,heading:Math.PI/2,position:0});
test('same exact engine consumes two separately sealed synthetic context packages; original descriptor build remains incompatible',async()=>{
 const {a,b}=fixtures;
 assert.notEqual(a.courseId,b.courseId);assert.notEqual(a.context.contextSha256,b.context.contextSha256);
 assert.deepEqual(a.engine,b.engine);assert.notEqual(a.context.context.competition.competitionId,b.context.context.competition.competitionId);
 assert.deepEqual(a.context.context.lineup.map(h=>h.localNumber),b.context.context.lineup.map(h=>h.localNumber));
 assert.notEqual(a.conditions.snapshot.greenSpeed,b.conditions.snapshot.greenSpeed);
 const sa=await openSyntheticEngineSession(a),sb=await openSyntheticEngineSession(b);
 const a0=sa.snapshot(),b0=sb.snapshot();const a1=sa.play(shot(a0));
 assert.equal(a1.results.length,1);assert.deepEqual(sb.snapshot(),b0);
 assert.throws(()=>sb.play(shot(a0)),/scope mismatch/);
 const b1=sb.play(shot(b0));assert.deepEqual(sa.snapshot(),a1);
 assert.notEqual(a1.shots[0].outcome.metrics.wind.windSeed,b1.shots[0].outcome.metrics.wind.windSeed);
 assert.notEqual(a1.shots[0].outcome.metrics.total,b1.shots[0].outcome.metrics.total);
 const a2=sa.play(shot(a1)),a3=sa.play(shot(a2));
 assert.equal(a3.complete,true);assert.equal(a3.score.total,3);assert.equal(a3.score.relative,-9);
 assert.equal(sb.snapshot().results.length,1);assert.throws(()=>sa.play(shot(a3)),/complete/);
 assert.notEqual(a3.results[0].holeId,b1.results[0].holeId);
 const replay=await openSyntheticEngineSession(a);
 for(const cmd of a3.shots){replay.play(cmd)}assert.deepEqual(replay.snapshot(),a3);
});
test('fixture adapter fails closed for cross-course context, tampering, wrong engine/descriptor, missing grant, wrong independently expected digest',async()=>{
 const {a,b}=fixtures;
 await assert.rejects(()=>openSyntheticEngineSession({...a,context:b.context}),/digest|scope|historical/i);
 await assert.rejects(()=>openSyntheticEngineSession({...b,authorize:async()=>false}),/access denied/i);
 await assert.rejects(()=>openSyntheticEngineSession({...a,engine:{...a.engine,artifactSha256:'0'.repeat(64)}}),/trusted build/);
 await assert.rejects(()=>openSyntheticEngineSession({...a,expectedContextSha256:b.context.contextSha256}),/digest/);
 await assert.rejects(()=>openSyntheticEngineSession({...a,bytes:b.bytes}),/digest/);
 const tampered=structuredClone(a.context);tampered.context.lineup[0].pinPosition.x+=1;
 await assert.rejects(()=>openSyntheticEngineSession({...a,context:tampered}),/digest/);
});
test('session invalid stroke is atomic; deterministic replay, stable IDs and private state',async()=>{
 const s=await openSyntheticEngineSession(fixtures.a),before=s.snapshot();
 assert.throws(()=>s.play({...shot(before),power:.2151}),/Invalid engine shot/);
 assert.deepEqual(s.snapshot(),before);
 assert.throws(()=>s.play({...shot(before),releaseTick:-1}),/Invalid engine shot/);assert.deepEqual(s.snapshot(),before);
 before.round.ball.x=9999;assert.notEqual(s.snapshot().round.ball.x,9999);
 const advanced=s.play(shot(s.snapshot()));assert.equal(advanced.revision,1);
 assert.throws(()=>s.play({...shot(advanced),releaseTick:0}),/Invalid engine shot/);
 assert.deepEqual(s.snapshot(),advanced);
});
test('generic course construction math is retained without any real hole: neutral test plane and contour only',()=>{
 const rect='M -4 -4 L 4 -4 L 4 4 L -4 4 Z';
 const c=createCourse({plan:{metresPerUnit:1},shapes:{green:rect,fairway:rect},bounds:{minX:-5,maxX:5,minZ:-5,maxZ:5},tees:[{id:'tee',x:0,z:0}],pins:[{id:'pin',x:2,z:0}],terrain:{baseRipple:0,rippleLength:1,bunkerDepth:0,bunkerBlend:1},green:{center:[0,0],blend:[10,10],front:-4,depth:8,backToFrontRise:.1}});
 assert.equal(c.surface(0,0),'green');assert.equal(c.surface(5,5),'rough');assert.ok(c.ground(2,0)>c.ground(-2,0));
 const round=createRound(c);assert.ok(Number.isFinite(round.state.ball.y));
});
test('pennant color is configurable and neutral, with the original pole/ball and grid geometry retained',()=>{
 const p=Visuals.createVisuals({ground:()=>0,surface:()=> 'green',greenBounds:{minX:-1,maxX:1,minZ:-1,maxZ:1},flagColor:[.2,.5,.8]});
 const mesh=[];p.pennant(mesh,0,0,0,[1,0,0]);
 assert.equal(mesh.length,18);assert.deepEqual(mesh.slice(3,6),[.2,.5,.8]);
 assert.deepEqual(mesh.slice(0,3),[0,1.94,0]);
});
test('V0.2B deployable artifact contains only exact independently pinned engine runtime, no reference or engine test fixtures',async()=>{
 const dist=await readdir(new URL('../dist/',import.meta.url),{recursive:true});
 assert.ok(!dist.some(f=>f.startsWith('engine/testing')||f.includes('vector-')||f==='engine/baseline.json'));
 const manifest=await load('../dist/artifact-manifest.json');const pinned=await load('../engine/releases/0.1.0/manifest.json');for(const [path,sha] of Object.entries(pinned.files))assert.equal(manifest.sha256['engine/releases/0.1.0/'+path],sha);
 const r=await load('../dist/release.json');assert.equal(r.displayVersion,'V0.2B.1');assert.equal(r.capabilities.gameplay,true);
});
