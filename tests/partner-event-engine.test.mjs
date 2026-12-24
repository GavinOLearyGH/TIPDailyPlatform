import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {EVENT,createEvent,recordAttempt,metrics,scoreShot,sampleLeaderboard} from '../partner-event/event-model-v13.mjs';
const dist=process.env.TIP_PARTNER_EVENT_DIST?pathToFileURL(resolve(process.env.TIP_PARTNER_EVENT_DIST)+'/'):new URL('../dist/',import.meta.url);
test('five independent actual TIPLinks Hole 16 shots with exact replay and fixed conditions',async()=>{
 const [{clusterData},{createLabCatalog}]=await Promise.all([import(new URL('tiplinks/cluster-v38.generated.mjs',dist)),import(new URL('construction/provider.mjs',dist))]);
 const cat=await createLabCatalog(clusterData);assert.equal(cat.list.length,18);assert.equal(cat.list.find(h=>h.slug===EVENT.slug).tees[0].yardage,155);
 let state=createEvent();
 for(const [club,power,delta,position] of [['6 Iron',.95,0,0],['7 Iron',.96,.015,.1],['5 Iron',.9,0,0],['Driver',1,.22,.85],['8 Iron',.8,-.11,-.6]]){
  const a=await cat.open({...EVENT,sessionId:'partner-event-test-'+state.attempts.length});
  const before=a.session.snapshot();assert.equal(before.revision,0);assert.equal(before.round.strokes,0);
  const cmd={holeId:a.slot.holeId,club,power,heading:Math.atan2(a.slot.pinPosition.z-a.slot.teePosition.z,a.slot.pinPosition.x-a.slot.teePosition.x)+delta,position,releaseTick:0,shotType:''};
  const after=a.session.play(cmd),o=after.shots.at(-1).outcome,r=a.animationRound(before,cmd);let ticks=0;
  while(['air','roll','drop'].includes(r.state.ball.mode)&&ticks++<21600)r.step();
  assert.deepEqual(r.state,after.round);
  state=recordAttempt(state,scoreShot({outcome:o,pin:a.slot.pinPosition,surface:a.course.surface(o.to.x,o.to.z)}));
 }
 assert.deepEqual(metrics(state).attempts,5);assert.equal(state.finished,true);assert.equal(metrics(state).greens,3);assert.equal(sampleLeaderboard(state).length,5);
});

import {HOLES,validateEvent} from '../partner-event/event-config.mjs';
test('all four configuration par 3s map to admitted course/tee/pin metadata and actual engine sessions',async()=>{
 const [{clusterData},{createLabCatalog}]=await Promise.all([import(new URL('tiplinks/cluster-v38.generated.mjs',dist)),import(new URL('construction/provider.mjs',dist))]);const cat=await createLabCatalog(clusterData);
 assert.deepEqual(cat.list.filter(x=>x.par===3).map(x=>x.slug),HOLES.map(x=>x.slug));
 for(const [i,h] of HOLES.entries()){
  const c=validateEvent({...EVENT,slug:h.slug,pinId:i%2?'rear-right':'front',stimp:9+i,wind:['calm','cross','head','wsw'][i],precipitation:i%2?'wet':'dry',attempts:2});
  const actual=cat.list.find(r=>r.slug===h.slug);assert.equal(actual.tees.find(t=>t.teeId==='standard').yardage,h.yards);assert.ok(actual.pins.some(p=>p.pinId===c.pinId));
  const a=await cat.open({...c,sessionId:'configured-'+i});assert.equal(a.slot.localNumber,h.number);assert.equal(a.slot.pinId,c.pinId);assert.equal(a.conditions.snapshot.greenSpeed,c.stimp);assert.equal(a.conditions.snapshot.precipitation,c.precipitation);assert.equal(a.conditions.snapshot.windModel.id,'fixed');
  const before=a.session.snapshot(),cmd={holeId:a.slot.holeId,club:'4 Iron',power:.85,heading:Math.atan2(a.slot.pinPosition.z-a.slot.teePosition.z,a.slot.pinPosition.x-a.slot.teePosition.x),position:0,releaseTick:0,shotType:''};
  const after=a.session.play(cmd),r=a.animationRound(before,cmd);let ticks=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&ticks++<21600)r.step();assert.deepEqual(r.state,after.round);assert.equal(after.revision,1);
 }
});
