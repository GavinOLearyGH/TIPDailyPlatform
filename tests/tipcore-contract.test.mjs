// TIPCore 0.2.0 pinned test vectors; two distribution-specific tests replaced by platform pin/allowlist tests.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const read=async name=>JSON.parse(await readFile(new URL('../vendor/tipcore-course/course/1.0.0/fixtures/'+name+'.json',import.meta.url),'utf8'));
const [a,a2,b,b2,b3,ca,ca2,cb,sa,sa2,sb,trust,pPublic,pPrivate,pHybrid,pEvent]=await Promise.all(['course-a-1.0.0','course-a-1.1.0','course-b-1.0.0','course-b-1.1.0','course-b-1.2.0','context-a','context-a-revised','context-b','conditions-a','conditions-a-revised','conditions-b','trusted-identities','policy-public','policy-private','policy-hybrid','policy-event-specific'].map(read));
const {realm,engine,provider}=trust;
const clone=structuredClone, change=(v,f)=>{const x=clone(v);f(x);return x;};
const aIds=a.manifest.holes.map(h=>h.holeId),bIds=b.manifest.holes.map(h=>h.holeId);
const reject=(f,code)=>assert.rejects(f,e=>e instanceof C.ContractError&&e.code===code);
const throws=(f,code)=>assert.throws(f,e=>e instanceof C.ContractError&&e.code===code);
const at=ca.context.clock.opensAt, later='2027-03-14T12:00:00.000Z';
const fixtureOpts={allowFixture:true};
const args=(pkg=a,conditions=sa,ctx=ca)=>({pkg,conditions,realm,engine,provider,kind:ctx.context.kind,modeId:ctx.context.modeId,layoutId:ctx.context.layout.layoutId,holeIds:ctx.context.lineup.map(h=>h.holeId),occurrence:ctx.context.competition?.occurrence});
const restore=(pkg=a,conditions=sa,ctx=ca,overrides={})=>({pkg,conditions,expectedContextSha256:ctx.contextSha256,trustedEngine:engine,trustedProvider:provider,realm,courseId:ctx.context.course.courseId,allowFixture:true,at:later,...overrides});
const scope=(ctx=ca)=>({realm,courseId:ctx.context.course.courseId,recordKind:'attempt',recordId:'round-1',competitionId:ctx.context.competition.competitionId,attemptId:'attempt-1',contextSha256:ctx.contextSha256,subjectRef:'synthetic-subject'});
test('published schemas exactly match frozen runtime definitions',async()=>{
  for(const [name,s] of Object.entries(C.schemas)) assert.deepEqual(JSON.parse(await readFile(new URL('../vendor/tipcore-course/course/1.0.0/schemas/'+name+'.schema.json',import.meta.url),'utf8')),s);
  assert.ok(Object.isFrozen(C.schemas['course-package'].properties));
});
test('canonical JSON sorts object keys, preserves arrays and normalizes -0',async()=>{
  assert.equal(C.canonicalJSON({z:[2,1],a:-0}),'{"a":0,"z":[2,1]}');
  assert.equal(await C.digestJSON({a:0,z:[2,1]}),await C.digestJSON({z:[2,1],a:-0}));
  assert.notEqual(await C.digestJSON([1,2]),await C.digestJSON([2,1]));
});
test('strict parser rejects duplicate escaped keys, unsafe values and invalid JSON',()=>{
  for(const data of ['{"a":1,"\\u0061":2}','{"x":{"x":1,"x":2}}','[1,]','1e999','9007199254740993','"\\ud800"','{} null','{"a":01}'])throws(()=>C.parseContractJSON(data),'invalid-json');
  assert.deepEqual(C.parseContractJSON(' {"__proto__":{"ok":true},"x":[1,true,null,"😀"]} '),JSON.parse('{"__proto__":{"ok":true},"x":[1,true,null,"😀"]}'));
  for(const value of [Infinity,undefined,new Date(),[,1],{x:NaN},Object.defineProperty({},'x',{get(){return 1;},enumerable:true})])throws(()=>C.canonicalJSON(value),'invalid-json');
});
test('all five fixture package revisions validate; no playable fixtures or real geometry',async()=>{
  for(const pkg of [a,a2,b,b2,b3]){await C.assertPackage(pkg);assert.equal(pkg.manifest.purpose,'synthetic-fixture');assert.ok(pkg.manifest.artifacts.every(x=>x.kind==='descriptor'&&x.mediaType==='text/plain'));}
  await C.assertCatalog([a2,b3],[a,b,b2]);
});
test('identical local hole numbers and isolated stable course/hole IDs',()=>{
  assert.deepEqual(a.manifest.layouts[0].slots.map(s=>s.localNumber),[1,2,3]);
  assert.deepEqual(b.manifest.layouts[0].slots.map(s=>s.localNumber),[1,2,3]);
  assert.equal(new Set([...aIds,...bIds]).size,6);assert.notEqual(a.manifest.courseId,b.manifest.courseId);
  assert.equal(C.scorecard(a.manifest,'foundation-three').totalPar,12);
  assert.equal(C.scorecard(a.manifest,'foundation-three').totalYardage,920);
});
test('fixture revisions retain hole IDs and pin geometry/layout revisions',()=>{
  assert.deepEqual(a2.manifest.holes.map(h=>h.holeId),aIds);
  assert.equal(a2.manifest.holes[0].geometryRevision,'g2');assert.equal(a2.manifest.layouts[0].revision,'2');
  assert.deepEqual(a2.manifest.layouts[0].slots.map(s=>s.holeId),[aIds[1],aIds[0],aIds[2]]);
});
for(const [name,mutate,code] of [
 ['unknown contract',m=>m.contractVersion='2.0.0','schema-invalid'],
 ['invalid UUID',m=>m.courseId='some-course','schema-invalid'],
 ['invalid whitespace ID',m=>m.slug='fixture-a\n','schema-invalid'],
 ['extra manifest property',m=>m.playerData={},'schema-invalid'],
 ['duplicate hole',m=>m.holes.push(clone(m.holes[0])),'duplicate-id'],
 ['wrong hole owner',m=>m.holes[0].courseId=b.manifest.courseId,'wrong-course'],
 ['duplicate layout number',m=>m.layouts[0].slots[1].localNumber=1,'duplicate-id'],
 ['wrong ordered position',m=>m.layouts[0].slots[1].position=3,'invalid-layout'],
 ['dangling hole',m=>m.layouts[0].slots[0].holeId=bIds[0],'invalid-reference'],
 ['dangling tee',m=>m.layouts[0].slots[0].teeId='unknown','invalid-reference'],
 ['dangling geometry',m=>m.holes[0].geometryArtifactId='unknown','invalid-reference'],
 ['geometry revision conflict',m=>m.holes[0].geometryRevision='bad','geometry-revision'],
 ['out of bounds pin',m=>m.holes[0].pins[0].position.x=999,'invalid-coordinate'],
 ['invalid par',m=>m.holes[0].par=2,'schema-invalid'],
 ['invalid yardage',m=>m.holes[0].tees[0].yardage=0,'schema-invalid'],
 ['insecure asset path',m=>m.artifacts[0].path='../private.txt','invalid-path'],
 ['external asset path',m=>m.artifacts[0].path='https://example.com/file','invalid-path'],
 ['missing rights',m=>delete m.artifacts[0].rightsRef,'schema-invalid'],
 ['public references private',m=>m.artifacts[0].visibility='restricted','visibility-conflict'],
 ['play9 on three holes',m=>{m.modes[2].available=true;m.modes[2].layoutId='foundation-three';},'unavailable-mode'],
 ['cross-country without world',m=>{m.modes[6].available=true;m.modes[6].layoutId='foundation-three';},'capability-conflict'],
 ['unsupported driving range',m=>{m.modes[5].available=true;m.modes[5].layoutId='foundation-three';},'capability-conflict'],
 ['world capability missing descriptor',m=>m.capabilities.connectedWorld=true,'capability-conflict'],
 ['invalid timezone',m=>m.timeZone='Not/AZone','invalid-zone'],
 ['ambiguous alias',m=>m.aliases=[m.slug],'duplicate-id'],
 ['synthetic fixture with real geometry type',m=>m.artifacts[0].kind='geometry','fixture-only']
])test('manifest rejects '+name,()=>throws(()=>C.assertManifest(change(a.manifest,mutate)),code));
test('manifest hash rejects tampering; rewritten package version and layout revision rejected',async()=>{
  await reject(()=>C.assertPackage(change(a,x=>x.manifest.displayName='tampered')),'digest-mismatch');
  const rewrite=await C.sealPackage(change(a.manifest,m=>m.displayName='changed'));
  await reject(()=>C.assertCatalog([rewrite],[a]),'version-rewrite');
  const layoutRewrite=await C.sealPackage(change(a2.manifest,m=>m.layouts[0].revision='1'));
  await reject(()=>C.assertCatalog([layoutRewrite],[a]),'version-rewrite');
  const geoRewrite=await C.sealPackage(change(a2.manifest,m=>{m.holes[0].geometryRevision='g1';m.artifacts[0].revision='g1';}));
  await reject(()=>C.assertCatalog([geoRewrite],[a]),'version-rewrite');
});
test('catalog rejects reused hole ID across courses and route collision',async()=>{
  const copied=await C.sealPackage(change(b.manifest,m=>{m.holes[0].holeId=aIds[0];m.layouts[0].slots[0].holeId=aIds[0];}));
  await reject(()=>C.assertCatalog([a,copied]),'wrong-course');
  const route=await C.sealPackage(change(b.manifest,m=>m.slug=a.manifest.slug));
  await reject(()=>C.assertCatalog([a,route]),'duplicate-route');
});
test('artifact checksums correspond to actual harmless descriptors and exact byte length',async()=>{
  for(const pkg of [a,a2,b,b2,b3]){
    const bytes=new Map(await Promise.all(pkg.manifest.artifacts.map(async x=>[x.artifactId,new Uint8Array(await readFile(new URL('../vendor/tipcore-course/course/1.0.0/fixtures/'+x.path,import.meta.url)))])));
    await C.verifyArtifacts(pkg,bytes);
    bytes.set(pkg.manifest.artifacts[0].artifactId,new Uint8Array([0]));
    await reject(()=>C.verifyArtifacts(pkg,bytes),'digest-mismatch');
  }
  assert.equal(await C.sha256Bytes(new Uint8Array(await readFile(new URL('../vendor/tipcore-course/course/1.0.0/fixtures/descriptors/engine-reference.txt',import.meta.url)))),engine.artifactSha256);
});
test('engine/provider compatibility requires exact trusted build and opt-in fixture mode',async()=>{
  assert.equal(await C.assertCompatible(a,engine,provider,fixtureOpts),true);
  await reject(()=>C.assertCompatible(a,engine,provider),'fixture-only');
  await reject(()=>C.assertCompatible(a,{...engine,artifactSha256:'a'.repeat(64)},provider,fixtureOpts),'incompatible-engine');
  await reject(()=>C.assertCompatible(a,engine,{...provider,version:'1.0.1'},fixtureOpts),'incompatible-provider');
});
test('archive resolver never substitutes latest course package',async()=>{
  assert.deepEqual(await C.resolveArchivedPackage(C.courseReference(a),[a2,a,b]),a);
  await reject(()=>C.resolveArchivedPackage(C.courseReference(a),[a2,b]),'historical-unavailable');
});
test('public build guard rejects private manifest, hidden artifacts and unknown paths',async()=>{
  assert.equal(await C.assertPublicPackageAdmission(a,a.manifest.artifacts.map(x=>x.path),{includeManifest:true}),true);
  await reject(()=>C.assertPublicPackageAdmission(b,[]),'private-artifact');
  await reject(()=>C.assertPublicPackageAdmission(b2,[],{includeManifest:true}),'private-artifact');
  await reject(()=>C.assertPublicPackageAdmission(b2,[b2.manifest.artifacts[2].path]),'private-artifact');
  await reject(()=>C.assertPublicPackageAdmission(a,['other-file.txt']),'private-artifact');
});
test('New York and Dublin daily boundaries, including DST 23 and 25 hour days',()=>{
  const vectors=[
    ['2027-03-14','America/New_York','2027-03-14T05:00:00.000Z','2027-03-15T04:00:00.000Z',23],
    ['2027-11-07','America/New_York','2027-11-07T04:00:00.000Z','2027-11-08T05:00:00.000Z',25],
    ['2027-03-28','Europe/Dublin','2027-03-28T00:00:00.000Z','2027-03-28T23:00:00.000Z',23],
    ['2027-10-31','Europe/Dublin','2027-10-30T23:00:00.000Z','2027-11-01T00:00:00.000Z',25]
  ];
  for(const [date,zone,opensAt,closesAt,hours] of vectors){const w=C.challengeWindow(date,zone);assert.deepEqual(w,{challengeDate:date,timeZone:zone,opensAt,closesAt});assert.equal((C.instantMs(closesAt)-C.instantMs(opensAt))/3600000,hours);assert.equal(C.isInsideWindow(w,opensAt),true);assert.equal(C.isInsideWindow(w,closesAt),false);}
  assert.equal(C.challengeDateAt('2027-03-14T04:30:00.000Z','America/New_York'),'2027-03-13');
  assert.equal(C.challengeDateAt('2027-03-14T04:30:00.000Z','Europe/Dublin'),'2027-03-14');
});
test('clock rejects invalid dates, unsupported timezone, skipped/ambiguous midnight',()=>{
  for(const date of ['2027-02-29','2027-13-01','2027-04-31'])throws(()=>C.challengeWindow(date,'UTC'),'invalid-date');
  assert.equal(C.challengeWindow('2028-02-29','UTC').closesAt,'2028-03-01T00:00:00.000Z');
  throws(()=>C.challengeWindow('2011-12-30','Pacific/Apia'),'unsupported-midnight');
  throws(()=>C.challengeWindow('2020-11-01','America/Havana'),'unsupported-midnight');
  throws(()=>C.challengeWindow('2027-03-14','+05:00'),'invalid-zone');
});
test('logical occurrence and official attempt key distinct across courses, stable across revisions',async()=>{
  assert.notEqual(ca.context.competition.competitionId,cb.context.competition.competitionId);
  assert.equal(ca.context.competition.competitionId,ca2.context.competition.competitionId);
  assert.notEqual(ca.contextSha256,ca2.contextSha256);
  const official=c=>({...scope(c),recordKind:'official-attempt'});
  assert.equal(C.previewRecordKey(official(ca)),C.previewRecordKey({...official(ca2),attemptId:'second-attempt',recordId:'other-round'}));
  assert.notEqual(C.previewRecordKey(official(ca)),C.previewRecordKey(official(cb)));
  throws(()=>C.assertSamePublishedCompetition(ca,ca2),'competition-conflict');
  assert.equal(C.assertSamePublishedCompetition(ca,ca),true);
  await reject(()=>C.competitionIdentity({...ca.context.competition.occurrence,occurrenceSlot:'second'}),'invalid-competition');
});
test('conditions and context frozen deep, deterministic, exact historical restore',async()=>{
  const context=await C.createContext(args(),{at,...fixtureOpts});
  assert.deepEqual(context,ca);assert.ok(Object.isFrozen(context.context.lineup[0].teePosition));
  assert.ok(Object.isFrozen(context.context.course));
  assert.deepEqual(await C.restoreContext(ca,restore()),ca);
  assert.deepEqual(await C.restoreContext(ca,restore(a,sa,ca,{purpose:'historical',at:'2030-01-01T00:00:00.000Z'})),ca);
  await reject(()=>C.restoreContext(ca,restore(a2,sa2)),'historical-unavailable');
  await reject(()=>C.restoreContext(ca,restore(a,sb)),'wrong-course');
});
test('conditions reject tampered weather, wrong pin, policy, clock and course',async()=>{
  await reject(()=>C.assertConditions(change(sa,s=>s.snapshot.windVector.x=6),a),'digest-mismatch');
  await reject(()=>C.sealConditions(change(sa.snapshot,s=>s.pins[0].position.x=9),a),'pin-mismatch');
  await reject(()=>C.sealConditions(change(sa.snapshot,s=>s.weatherPolicy.version='2.0.0'),a),'policy-mismatch');
  await reject(()=>C.sealConditions(change(sa.snapshot,s=>s.clock.closesAt='2027-03-15T05:00:00.000Z'),a),'clock-mismatch');
  await reject(()=>C.sealConditions(sa.snapshot,b),'wrong-course');
});
test('context rejects unavailable fixture gameplay, wrong course/realm, wrong lineup and expired round',async()=>{
  await reject(()=>C.createContext(args(),{at}),'fixture-only');
  await reject(()=>C.createContext({...args(),realm:{...realm,environment:'production'}},{at,...fixtureOpts}),'fixture-only');
  await reject(()=>C.createContext({...args(),holeIds:bIds},{at,...fixtureOpts}),'invalid-lineup');
  await reject(()=>C.createContext({...args(),holeIds:aIds.slice(0,2)},{at,...fixtureOpts}),'invalid-lineup');
  await reject(()=>C.createContext(args(),{at:ca.context.clock.closesAt,...fixtureOpts}),'expired');
  await reject(()=>C.restoreContext(ca,restore(a,sa,ca,{courseId:b.manifest.courseId})),'scope-mismatch');
  await reject(()=>C.restoreContext(ca,restore(a,sa,ca,{at:ca.context.clock.closesAt})),'expired');
  await reject(()=>C.restoreContext(change(ca,c=>c.context.lineup[0].par=5),restore()),'digest-mismatch');
  await reject(()=>C.restoreContext(ca,restore(a,sa,ca,{expectedContextSha256:'a'.repeat(64)})),'digest-mismatch');
});
test('practice and event context separate from daily occurrence identity',async()=>{
  const practice=await C.createContext({...args(),kind:'practice',modeId:'choose-hole',holeIds:[aIds[0]],occurrence:undefined,practiceSessionId:'practice-1'},{at,...fixtureOpts});
  assert.equal(practice.context.competition,undefined);assert.equal(practice.context.practiceSessionId,'practice-1');
  assert.deepEqual(await C.restoreContext(practice,restore(a,sa,practice,{at:'2027-03-15T12:00:00.000Z'})),practice);
  const occurrence={...ca.context.competition.occurrence,kind:'event',eventId:'event-a',activityId:'activity-a',hostCourseId:a.manifest.courseId};
  const eventWindow={opensAt:at,closesAt:'2027-03-16T05:00:00.000Z'};
  const event=await C.createContext({...args(),kind:'event',occurrence,eventWindow},{at,...fixtureOpts});
  assert.notEqual(event.context.competition.competitionId,ca.context.competition.competitionId);
  assert.deepEqual(await C.restoreContext(event,restore(a,sa,event,{at:'2027-03-15T12:00:00.000Z'})),event);
  await reject(()=>C.competitionIdentity({...occurrence,hostCourseId:b.manifest.courseId}),'invalid-competition');
});
test('resume reference binds exact activity, context, scope and expiry without shared storage',()=>{
  const ref={contractVersion:'1.0.0',realm,course:ca.context.course,kind:'daily',competitionId:ca.context.competition.competitionId,activityRef:'attempt-1',contextSha256:ca.contextSha256,expiresAt:ca.context.clock.closesAt};
  assert.equal(C.assertResumeReference(ref,{saved:ca,activityRef:'attempt-1',at:later}),true);
  throws(()=>C.assertResumeReference(ref,{saved:cb,activityRef:'attempt-1',at:later}),'scope-mismatch');
  throws(()=>C.assertResumeReference(ref,{saved:ca,activityRef:'attempt-2',at:later}),'scope-mismatch');
  throws(()=>C.assertResumeReference(ref,{saved:ca,activityRef:'attempt-1',at:ref.expiresAt}),'expired');
  throws(()=>C.assertResumeReference({...ref,expiresAt:'2027-03-16T00:00:00.000Z'},{saved:ca,activityRef:'attempt-1',at:later}),'invalid-expiry');
});
test('scope keys and records isolate courses, deployment, attempts, competition and hole',()=>{
  assert.notEqual(C.previewRecordKey(scope(ca)),C.previewRecordKey(scope(cb)));
  assert.equal(C.assertScopeMatch(scope(),scope()),true);
  assert.equal(C.assertScopeForContext(scope(),ca),true);
  throws(()=>C.assertScopeForContext(scope(cb),ca),'scope-mismatch');
  throws(()=>C.assertScopeMatch(scope(),{...scope(),attemptId:'attempt-2'}),'scope-mismatch');
  throws(()=>C.assertScopeMatch(scope(),{...scope(),realm:{...realm,deploymentId:'other-preview'} }),'scope-mismatch');
  throws(()=>C.previewRecordKey({...scope(),realm:{...realm,environment:'production'}}),'wrong-realm');
  const shot={...scope(),recordKind:'pending-shot',holeId:aIds[0],lineupPosition:1};
  assert.equal(C.assertScopeForContext(shot,ca),true);
  throws(()=>C.assertScopeForContext({...shot,holeId:aIds[1]},ca),'scope-mismatch');
  throws(()=>C.assertRecordScope(change(scope(),s=>delete s.subjectRef)),'scope-missing');
});
test('every scoped data domain denies cross-course records and has required parents',()=>{
  const base=scope(), extra={
    conditions:{packageSha256:a.manifestSha256,snapshotId:sa.snapshot.snapshotId,challengeDate:ca.context.clock.challengeDate},
    attempt:{},'pending-shot':{holeId:aIds[0],lineupPosition:1},'official-attempt':{},result:{},leaderboard:{},archive:{},replay:{},achievement:{},tgn:{},admin:{permissionScope:'staff'},cache:{packageSha256:a.manifestSha256,permissionScope:'public'}
  };
  for(const [recordKind,fields] of Object.entries(extra)){const s={...base,recordKind,...fields};assert.equal(C.assertScopeForContext(s,ca),true);throws(()=>C.assertScopeMatch(s,{...s,courseId:b.manifest.courseId}),'scope-mismatch');}
  const practice={realm,courseId:a.manifest.courseId,recordKind:'practice',recordId:'practice-1',practiceSessionId:'practice-1',contextSha256:ca.contextSha256};
  const event={...base,recordKind:'event',eventId:'event-1',activityId:'event-activity-1'};
  for(const s of [practice,event]){C.assertRecordScope(s);throws(()=>C.assertScopeMatch(s,{...s,courseId:b.manifest.courseId}),'scope-mismatch');}
});
const request=(pkg,action='play',resourceId='foundation-three',holeIds=pkg.manifest.holes.map(h=>h.holeId),extra={})=>({realm,courseId:pkg.manifest.courseId,action,resourceId,holeIds,at:later,...extra});
const grant=(pkg,audience='member',actions=['play'],resourceIds=['foundation-three'],holeIds=bIds,extra={})=>({simulationOnly:true,realm,courseId:pkg.manifest.courseId,grantId:'synthetic-grant',audience,actions,resourceIds,holeIds,opensAt:'2027-03-14T00:00:00.000Z',expiresAt:'2027-03-15T00:00:00.000Z',revoked:false,...extra});
const access=(pkg,policy,req,grants=[])=>C.evaluateMockAccess({pkg,policy,request:req,grants});
test('mock public guests play without identity but no implied results/post/admin grants',async()=>{
  assert.equal((await access(a,pPublic,request(a))).allowed,true);
  for(const action of ['post','results','replay','community','admin','export'])assert.equal((await access(a,pPublic,request(a,action))).allowed,false);
  assert.equal((await access(a,pPublic,request(a,'admin','course-admin',[]),[grant(a,'staff',['admin'],['course-admin'],[])])).allowed,true);
  assert.equal((await access(a,pPublic,request(a,'play','foundation-three',[]))).allowed,false);
});
test('mock private grant required and wrong-course/expired/revoked grant fails',async()=>{
  const req=request(b),g=grant(b);
  assert.equal((await access(b,pPrivate,req)).allowed,false);
  assert.equal((await access(b,pPrivate,req,[g])).allowed,true);
  for(const variant of [{...g,courseId:a.manifest.courseId},{...g,revoked:true},{...g,expiresAt:later},{...g,realm:{...realm,deploymentId:'other'}}])assert.equal((await access(b,pPrivate,req,[variant])).allowed,false);
});
test('mock hybrid guest permitted only entire eligible lineup and public assets',async()=>{
  assert.equal((await access(b2,pHybrid,request(b2,'play','public-two',bIds.slice(0,2)))).allowed,true);
  assert.equal((await access(b2,pHybrid,request(b2,'play','public-two',bIds))).allowed,false);
  assert.equal((await access(b2,pHybrid,request(b2))).allowed,false);
  assert.equal((await access(b2,pHybrid,request(b2),[grant(b2)])).allowed,true);
  assert.equal((await access(b2,pHybrid,request(b2,'asset','geometry-3',[bIds[2]]))).allowed,false);
});
test('mock event grant isolated from daily and admin, expiry exclusive',async()=>{
  const req=request(b3,'event-play','foundation-three',bIds,{eventId:'fixture-event'});
  const g=grant(b3,'event',['event-play'],['foundation-three'],bIds,{eventId:'fixture-event'});
  assert.equal((await access(b3,pEvent,req,[g])).allowed,true);
  assert.equal((await access(b3,pEvent,request(b3),[g])).allowed,false);
  assert.equal((await access(b3,pEvent,{...req,eventId:'other'},[g])).allowed,false);
  assert.equal((await access(b3,pEvent,{...req,at:g.expiresAt},[g])).allowed,false);
  assert.equal((await access(b3,pEvent,request(b3,'admin','course-admin',[],{eventId:'fixture-event'}),[g])).allowed,false);
});
test('mock policy fails closed for unknown policy, wrong realm, malformed request and real context',async()=>{
  for(const req of [{...request(a),realm:{...realm,environment:'production'}},{...request(a),courseId:b.manifest.courseId},{...request(a),action:'unknown'}])assert.equal((await access(a,pPublic,req)).allowed,false);
  assert.equal((await access(a,{...pPublic,policy:{...pPublic.policy,version:'2.0.0'}},request(a))).allowed,false);
  assert.equal((await access(a,{...pPublic,simulationOnly:false},request(a))).allowed,false);
});
test('connected-world fixture declarations require unique complete transforms and verified world revision',async()=>{
  const manifest=change(a.manifest,m=>{
    m.packageVersion='1.2.0';m.capabilities.connectedWorld=true;
    const base=m.artifacts[0];m.artifacts.push({...base,artifactId:'world',path:'descriptors/world.txt',revision:'w1'},{...base,artifactId:'topology',path:'descriptors/topology.txt',revision:'w1'});
    m.world={revision:'w1',artifactId:'world',frameId:'local',topologyArtifactId:'topology',transforms:aIds.map(holeId=>({holeId,translation:{x:0,y:0,z:0},yawRadians:0}))};
    m.modes[6].available=true;m.modes[6].layoutId='foundation-three';
  });
  const connected=await C.sealPackage(manifest);
  assert.equal(connected.manifest.capabilities.connectedWorld,true);
  throws(()=>C.assertManifest(change(manifest,m=>m.world.transforms.pop())),'invalid-world');
  throws(()=>C.assertManifest(change(manifest,m=>m.world.transforms[1].holeId=aIds[0])),'duplicate-id');
  const rewrite=await C.sealPackage(change(manifest,m=>{m.packageVersion='1.2.1';m.world.transforms[0].yawRadians=1;}));
  await reject(()=>C.assertCatalog([rewrite],[connected]),'version-rewrite');
});
test('guest policy cannot override private layout metadata, even for public subset',async()=>{
  const policy=change(pHybrid,p=>p.rules.push({action:'play',audience:'guest',resourceIds:['foundation-three'],holeIds:bIds.slice(0,2)}));
  assert.equal((await access(b2,policy,request(b2,'play','foundation-three',bIds.slice(0,2)))).allowed,false);
});
