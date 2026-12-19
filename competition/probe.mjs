import assert from 'node:assert/strict';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {FIXED_AT,SPLIT_AT} from '../courses/catalog.mjs';
import {loadFixtures} from '../courses/local-fixtures.mjs';
import {createSimulatedStore} from '../storage/simulated-store.mjs';
import {request,grant,evaluate,mockAuthorizer} from '../access/mock.mjs';
export async function probeFoundation(f){
 const {catalog,a,a2,b,b2,b3,pPublic,pPrivate,pHybrid,pEvent}=f??await loadFixtures();
 const ar=catalog.contextRef(a),br=catalog.contextRef(b),ar2=catalog.contextRef(a2);
 const mock=mockAuthorizer([{pkg:a,policy:pPublic},{pkg:a2,policy:pPublic},{pkg:b,policy:pPrivate,grants:[grant(b)]}]);
 const store=createSimulatedStore(catalog,{authorize:mock});
 const first=await store.start(ar),second=await store.start(br);
 await store.advance(ar,{},first.revision);
 assert.equal((await store.read(ar)).completedHoles,1);assert.equal((await store.read(br)).completedHoles,0);
 assert.notEqual(first.scope.competitionId,second.scope.competitionId);
 await assert.rejects(()=>store.start(ar2),e=>e.code==='competition-conflict');
 const historic=await catalog.restore(ar,{purpose:'historical',at:'2030-01-01T00:00:00.000Z'});
 assert.equal(historic.context.course.packageVersion,'1.0.0');
 const bIds=b.manifest.holes.map(h=>h.holeId),eventReq=request(b3,'event-play','foundation-three',bIds,{eventId:'fixture-event'}),eventGrant=grant(b3,'event',['event-play'],['foundation-three'],bIds,{eventId:'fixture-event'});
 const modes=[
  {model:'Public',allowed:(await evaluate(a,pPublic,request(a))).allowed,denied:!(await evaluate(a,pPublic,request(a,'post'))).allowed},
  {model:'Private',allowed:(await evaluate(b,pPrivate,request(b),[grant(b)])).allowed,denied:!(await evaluate(b,pPrivate,request(b))).allowed},
  {model:'Hybrid',allowed:(await evaluate(b2,pHybrid,request(b2,'play','public-two',bIds.slice(0,2)))).allowed,denied:!(await evaluate(b2,pHybrid,request(b2,'play','public-two',bIds))).allowed},
  {model:'Event-specific',allowed:(await evaluate(b3,pEvent,eventReq,[eventGrant])).allowed,denied:!(await evaluate(b3,pEvent,{...eventReq,at:eventGrant.expiresAt},[eventGrant])).allowed}
 ];
 assert.ok(modes.every(x=>x.allowed&&x.denied));await assert.rejects(()=>C.assertPublicPackageAdmission(b,[],{includeManifest:true}));
 return {simulationOnly:true,restrictedProjection:{slug:'fixture-b',label:'Course B',description:'Restricted synthetic fixture — local validation only',accessModels:modes.map(x=>x.model),scopeIsolationVerified:true},validation:{separateCompetition:true,independentProgress:true,historicalRevision:'1.0.0',revisionConflictRejected:true,differentLocalDates:[C.challengeDateAt(SPLIT_AT,a.manifest.timeZone),C.challengeDateAt(SPLIT_AT,b.manifest.timeZone)],modes}};
}
