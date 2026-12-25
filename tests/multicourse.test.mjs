import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {loadFixtures} from '../courses/local-fixtures.mjs';
import {createCatalog,parseRoute,FIXED_AT,SPLIT_AT} from '../courses/catalog.mjs';
import {createSimulatedStore} from '../storage/simulated-store.mjs';
import {request,grant,evaluate,mockAuthorizer} from '../access/mock.mjs';
import {probeFoundation} from '../competition/probe.mjs';
const f=await loadFixtures(),{catalog,a,a2,b,b2,b3,ca,ca2,cb,sa,sa2,sb,trust,pPublic,pPrivate,pHybrid,pEvent}=f;
const ar=catalog.contextRef(a),br=catalog.contextRef(b),ar2=catalog.contextRef(a2);
const ids=(p)=>p.manifest.holes.map(h=>h.holeId);
const auth=mockAuthorizer([{pkg:a,policy:pPublic},{pkg:a2,policy:pPublic},{pkg:b,policy:pPrivate,grants:[grant(b)]}]);
const store=(extra={})=>createSimulatedStore(catalog,{authorize:auth,...extra});
const code=(name)=>e=>e.code===name;
test('official bundle manifest course slice matches all shipped source bytes',async()=>{
 const p=JSON.parse(await readFile(new URL('../vendor/tipcore-course/pins.json',import.meta.url)));
 assert.equal(p.commit,'72b611e9dcf4b3d46fa4c9e799623980d3314aed');assert.equal(p.artifactZipSha256,'fa81331a01e5215673dd40e13b24fed37f687e89f8e448703d5662349ecad3d5');assert.equal(Object.keys(p.sha256).length,44);
 for(const [path,digest] of Object.entries(p.sha256))assert.equal(createHash('sha256').update(await readFile(new URL('../vendor/tipcore-course/'+path,import.meta.url))).digest('hex'),digest);
});
test('course catalog preserves IDs, local numbers, independent layouts and exact version routing',()=>{
 assert.deepEqual(a.manifest.layouts[0].slots.map(x=>x.localNumber),[1,2,3]);assert.deepEqual(b.manifest.layouts[0].slots.map(x=>x.localNumber),[1,2,3]);
 assert.notEqual(a.manifest.courseId,b.manifest.courseId);assert.equal(new Set([...ids(a),...ids(b)]).size,6);
 assert.deepEqual(ids(a),ids(a2));assert.equal(catalog.resolve('fixture-a').manifest.packageVersion,'1.1.0');assert.deepEqual(catalog.resolve('fixture-a','1.0.0'),a);assert.deepEqual(catalog.resolve('fixture-b','1.0.0'),b);
 assert.throws(()=>catalog.resolve('unknown'),/Unknown/);assert.throws(()=>catalog.resolve('fixture-a','9.0.0'));assert.throws(()=>catalog.resolve('fixture-a',undefined,'unknown'));assert.throws(()=>parseRoute('#course/fixture-a/abc'));
});
test('reject invalid provider, engine, missing descriptor, package and history rewrites',async()=>{
 const args={current:[a2,b3],history:[a,b,b2],trust,descriptorBytes:f.descriptorBytes,conditions:[sa,sa2,sb],savedContexts:[ca,ca2,cb]};
 await assert.rejects(()=>createCatalog({...args,trust:{...trust,provider:{...trust.provider,version:'9.0.0'}}}),code('incompatible-provider'));
 await assert.rejects(()=>createCatalog({...args,trust:{...trust,engine:{...trust.engine,buildId:'unknown-build'}}}),code('incompatible-engine'));
 await assert.rejects(()=>createCatalog({...args,descriptorBytes:new Map()}),/Missing descriptor/);
 const bad=structuredClone(a);bad.manifest.displayName='tampered';await assert.rejects(()=>createCatalog({...args,history:[bad,b,b2]}),code('digest-mismatch'));
 await assert.rejects(()=>catalog.restore({...ar,contextSha256:'a'.repeat(64)}),/Unknown archived context/);
 await assert.rejects(()=>catalog.restore({...ar,conditionsSha256:'f'.repeat(64)}),/Missing archived/);
});
test('exact historical restore preserves conditions, geometry, clock and full immutable context',async()=>{
 const ctx=await catalog.restore(ar,{purpose:'historical',at:'2030-01-01T00:00:00.000Z'});
 assert.deepEqual(ctx,ca);assert.ok(Object.isFrozen(ctx.context.lineup[0].teePosition));assert.ok(Object.isFrozen(catalog.archive[0].manifest));
 assert.notEqual((await catalog.restore(ar2)).contextSha256,ctx.contextSha256);
 await assert.rejects(()=>catalog.restore({...ar,course:br.course}),code('historical-unavailable'));
 await assert.rejects(()=>catalog.restore(ar,{at:ca.context.clock.closesAt}),code('expired'));
});
test('same date and mode same synthetic subject, independent attempts and versions cannot reopen',async()=>{
 const s=store();const one=await s.start(ar),two=await s.start(br);
 assert.equal(ca.context.clock.challengeDate,cb.context.clock.challengeDate);assert.equal(ca.context.modeId,cb.context.modeId);
 assert.notEqual(one.scope.competitionId,two.scope.competitionId);assert.notEqual(C.previewRecordKey(one.scope),C.previewRecordKey(two.scope));
 await s.advance(ar,{},0);assert.equal((await s.read(ar)).completedHoles,1);assert.equal((await s.read(br)).completedHoles,0);
 await assert.rejects(()=>s.start(ar),/already exists/);await assert.rejects(()=>s.start(ar2),code('competition-conflict'));
 await assert.rejects(()=>s.advance(ar,{},0),/Stale/);await assert.rejects(()=>s.read(ar,{attemptId:'wrong-attempt'}),code('scope-mismatch'));
});
test('stored envelopes reject wrong scope, corrupt/lost storage and stale revisions',async()=>{
 const records=new Map(),s=store({records}),one=await s.start(ar),two=await s.start(br);
 const key=C.previewRecordKey(one.scope),bkey=C.previewRecordKey(two.scope);
 records.set(key,records.get(bkey));await assert.rejects(()=>s.read(ar),code('scope-mismatch'));
 records.set(key,{scope:{...one.scope,realm:{...one.scope.realm,deploymentId:'wrong-preview'}},revision:0,completedHoles:0});await assert.rejects(()=>s.read(ar),code('scope-mismatch'));
 records.set(key,{scope:one.scope,revision:'bad',completedHoles:0});await assert.rejects(()=>s.read(ar),/Invalid saved envelope/);
 const broken=store({records:{get(){throw Error('unavailable')},set(){throw Error('quota')}}});await assert.rejects(()=>broken.start(ar),/Simulated storage unavailable/);
 const valid=store();const ctx=await catalog.restore(ar);assert.throws(()=>valid.scope(ctx,{kind:'pending-shot',holeId:ids(b)[0],lineupPosition:1}),code('scope-mismatch'));
 const oneKey=C.previewRecordKey(one.scope);assert.ok(oneKey.startsWith(C.PREVIEW_NAMESPACE));assert.notEqual(oneKey,C.previewRecordKey(two.scope));
});
test('exclusive competition windows and local dates in New York and Dublin, DST 23/25h',()=>{
 assert.equal(C.challengeDateAt(SPLIT_AT,a.manifest.timeZone),'2027-03-13');assert.equal(C.challengeDateAt(SPLIT_AT,b.manifest.timeZone),'2027-03-14');
 for(const [date,zone,hours] of [['2027-03-14','America/New_York',23],['2027-11-07','America/New_York',25],['2027-03-28','Europe/Dublin',23],['2027-10-31','Europe/Dublin',25]]){
  const w=C.challengeWindow(date,zone);assert.equal((Date.parse(w.closesAt)-Date.parse(w.opensAt))/3600000,hours);assert.equal(C.isInsideWindow(w,w.closesAt),false);
 }
 assert.throws(()=>C.challengeWindow('2011-12-30','Pacific/Apia'),code('unsupported-midnight'));assert.throws(()=>C.challengeWindow('2020-11-01','America/Havana'),code('unsupported-midnight'));
});
test('explicit mock policies deny unknown scope/action, partial hybrid lineup and expired event',async()=>{
 assert.equal((await evaluate(a,pPublic,request(a))).allowed,true);assert.equal((await evaluate(a,pPublic,request(a,'post'))).allowed,false);
 assert.equal((await evaluate(b,pPrivate,request(b))).allowed,false);assert.equal((await evaluate(b,pPrivate,request(b),[grant(b)])).allowed,true);
 assert.equal((await evaluate(b,pPrivate,request(b),[grant(a)])).allowed,false);
 assert.equal((await evaluate(b2,pHybrid,request(b2,'play','public-two',ids(b).slice(0,2)))).allowed,true);
 assert.equal((await evaluate(b2,pHybrid,request(b2,'play','public-two',ids(b)))).allowed,false);
 const q=request(b3,'event-play','foundation-three',ids(b),{eventId:'fixture-event'}),g=grant(b3,'event',['event-play'],['foundation-three'],ids(b),{eventId:'fixture-event'});
 assert.equal((await evaluate(b3,pEvent,q,[g])).allowed,true);assert.equal((await evaluate(b3,pEvent,{...q,at:g.expiresAt},[g])).allowed,false);assert.equal((await evaluate(b3,pEvent,{...q,eventId:'unknown'},[g])).allowed,false);
 await assert.rejects(()=>createSimulatedStore(catalog).start(br),/denied/);
});
test('public build admits public fixture, refuses restricted manifests and exposes only redacted B',async()=>{
 await C.assertPublicPackageAdmission(a,a.manifest.artifacts.map(x=>x.path),{includeManifest:true});
 for(const p of [b,b2,b3])await assert.rejects(()=>C.assertPublicPackageAdmission(p,[],{includeManifest:true}),code('private-artifact'));
 const {fixture}=await import('../dist/app/public-fixtures.generated.mjs');
 assert.deepEqual(fixture.packages,[a,a2]);assert.equal(fixture.contexts.length,2);
 const serialized=JSON.stringify(fixture);
 for(const p of [b,b2,b3]){assert.ok(!serialized.includes(p.manifest.courseId));assert.ok(!serialized.includes(p.manifestSha256));for(const h of ids(p))assert.ok(!serialized.includes(h));}
 assert.equal(fixture.summary.restrictedProjection.scopeIsolationVerified,true);
 assert.ok(fixture.summary.validation.modes.every(x=>x.allowed&&x.denied));
 const files=await readdir(new URL('../dist/',import.meta.url),{recursive:true});
 assert.ok(!files.some(x=>x.includes('fixtures/')||x.includes('local-fixtures')||x.includes('probe.mjs')||x.includes('engine/testing/')||x.includes('engine/baseline.json')));
});
test('local deterministic probe produces verified redacted projection',async()=>assert.deepEqual(await probeFoundation(f),await probeFoundation(f)));
test('all local runtime imports resolve within allowlisted artifact',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../dist/artifact-manifest.json',import.meta.url)));
 for(const path of Object.keys(manifest.sha256).filter(x=>x.endsWith('.mjs'))){
 const source=await readFile(new URL('../dist/'+path,import.meta.url),'utf8');
 for(const m of source.matchAll(/(?:\bfrom\s*|(?:^|[;\n])\s*import\s*)['"]([^'"]+)['"]/gm)){
 const url=new URL(m[1],new URL('https://example.invalid/TIPDailyPlatform/'+path));
 assert.equal(url.origin,'https://example.invalid');assert.ok(url.pathname.startsWith('/TIPDailyPlatform/'));assert.ok(Object.hasOwn(manifest.sha256,url.pathname.slice('/TIPDailyPlatform/'.length)),m[1]);
 }
 }
});
