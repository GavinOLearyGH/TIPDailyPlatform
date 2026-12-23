import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {EVENT,createEvent,recordAttempt,metrics,scoreShot,sampleLeaderboard} from '../partner-event/event-model.mjs';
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
