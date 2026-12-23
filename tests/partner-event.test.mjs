import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EVENT,createEvent,recordAttempt,finishEvent,metrics,scoreShot,sampleLeaderboard,scenario,feetLabel} from '../partner-event/event-model.mjs';
const pin={x:10,z:10};
const shot=(outcome,x=10,z=10,surface='green')=>scoreShot({outcome:{outcome,to:{x,z},metrics:{contact:'Clean',total:100}},pin,surface});
test('real settled proximity, ace and penalty scoring',()=>{
 assert.equal(shot('holed').feet,0);assert.equal(shot('holed').valid,true);
 const good=shot('rest',10.3048,10);assert.ok(Math.abs(good.feet-1)<1e-9);assert.equal(good.valid,true);
 assert.equal(shot('rest',10,10,'sand').valid,false);
 for(const outcome of ['water','out'])assert.equal(shot(outcome).valid,false);
 assert.throws(()=>shot('rest',NaN,10),/Invalid/);
});
test('five attempts, best valid result, completion and restart',()=>{
 let state=createEvent();state=recordAttempt(state,shot('rest',12,10,'rough'));
 assert.equal(metrics(state).best,null);state=recordAttempt(state,shot('rest',11,10));
 state=recordAttempt(state,shot('holed'));state=recordAttempt(state,shot('water'));state=recordAttempt(state,shot('rest',12,10));
 assert.equal(state.finished,true);assert.deepEqual(metrics(state),{attempts:5,remaining:0,greens:3,aces:1,best:0});
 assert.throws(()=>recordAttempt(state,shot('rest')),/remaining/);assert.equal(metrics(createEvent()).attempts,0);
 const early=finishEvent(recordAttempt(createEvent(),shot('rest')));assert.equal(early.finished,true);assert.throws(()=>recordAttempt(early,shot('rest')),/remaining/);
});
test('illustrative board is clearly separated and correctly sorted',()=>{
 const initial=sampleLeaderboard(createEvent());assert.equal(initial.length,4);assert.ok(initial.every(r=>r.example));
 const rows=sampleLeaderboard(recordAttempt(createEvent(),shot('holed')));assert.equal(rows[0].name,'You · this session');assert.equal(rows[0].rank,1);assert.equal(rows.filter(r=>!r.example).length,1);assert.equal(feetLabel(0),'ACE');
 assert.equal(sampleLeaderboard(recordAttempt(createEvent(),shot('rest',20,20,'rough'))).length,4);
});
test('scenario applies cents, boundaries and costs, not actual outcomes',()=>{
 assert.deepEqual(scenario({participants:100,contribution:20,sponsor:500,costs:250}),{participants:100,capacity:500,participationGross:2000,sponsors:500,gross:2500,costs:250,net:2250});
 assert.equal(scenario({participants:3.9,contribution:1.23,sponsor:.11,costs:100}).net,-96.2);
 assert.equal(scenario({participants:-9,contribution:-10,sponsor:'abc',costs:1}).net,-1);
});
test('review boundary and connected navigation',()=>{
 const html=readFileSync(new URL('../partner-event/index.html',import.meta.url),'utf8'),controller=readFileSync(new URL('../partner-event/event.mjs',import.meta.url),'utf8');
 assert.match(html,/noindex,nofollow/);assert.match(html,/Fictional event/);assert.match(html,/not a live competition/);assert.match(html,/No registration or payment/);
 assert.doesNotMatch(controller,/localStorage|sessionStorage|fetch\(/);
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const m of [...controller.matchAll(/\b(?:el|text)\('([^']+)'/g)])assert.ok(ids.includes(m[1]),m[1]);
 for(const m of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),m[1]);
 for(const f of ['app/main.mjs','marketing-partnerships/index.html','partnership-showcase/index.html'])assert.match(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/partner-event\/index.html/);
 assert.equal(EVENT.attempts,5);
});
